import { z } from 'zod';
import { AppError } from '@/shared/http/app-error';
import { businessDate } from '@/shared/lib/dates';
import { GUARANTOR_TERMS_VERSION } from '../domain/guarantor';
import type { GuarantorInvitationRepository, InvitationView } from '../domain/guarantor-invitation';
import { mergeGuarantor } from '../domain/participation';
import { isClosed, isInvitationExpired, withExpiry } from '../domain/rules';
import { CODE_LENGTH, checkCode, issueCode, NO_CODE, waitSeconds } from '../domain/verification-code';
import { changed, keepingHidden } from './demo-agreement-repository';
import {
  allAgreements,
  readAgreements,
  viewOfGuarantor,
  viewOfOwner,
  writeAgreements,
  type DemoStorage,
} from './demo-agreement-store';

const KEY = 'yuntox.guarantor-codes';
const proofKey = (token: string) => `yuntox.guarantor-proof.${token}`;

const codesSchema = z.record(
  z.string(),
  z.object({
    code: z.string().nullable(),
    sentAt: z.number(),
    attempts: z.number(),
    lockedUntil: z.number(),
  }),
);

const randomCode = (): string =>
  String((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 10 ** CODE_LENGTH).padStart(CODE_LENGTH, '0');

/** Links and codes of this browser only, and no message is ever sent. */
export function createDemoGuarantorInvitationRepository(
  storage: () => DemoStorage,
  session: () => Pick<Storage, 'getItem' | 'setItem'>,
  /** The account signed in, or empty. */
  account: () => string,
  now: () => number = Date.now,
): GuarantorInvitationRepository {
  const today = () => businessDate(new Date(now()));
  const readCodes = () => {
    try {
      return codesSchema.parse(JSON.parse(storage().getItem(KEY) ?? '{}'));
    } catch {
      throw new AppError('storage');
    }
  };
  const writeCodes = (codes: z.infer<typeof codesSchema>) => {
    try {
      storage().setItem(KEY, JSON.stringify(codes));
    } catch {
      throw new AppError('storage');
    }
  };

  const lookUp = (token: string) =>
    allAgreements(storage()).find(({ record }) => record.progress.invitation?.token === token);
  const phoneOf = (token: string) => lookUp(token)?.record.guarantorContact?.whatsapp;
  const signedIn = (): string => {
    try {
      return account();
    } catch {
      return '';
    }
  };
  const isVerified = (token: string): boolean => {
    const phone = phoneOf(token);
    return !!phone && (signedIn() === phone || session().getItem(proofKey(token)) === phone);
  };

  const stateOf = (token: string): InvitationView['state'] => {
    const found = lookUp(token);
    if (!found) return 'invalid';
    const record = withExpiry(found.record, today());
    if (isClosed(record) || record.progress.guarantor === 'declined') return 'closed';
    return isInvitationExpired(record, today()) ? 'expired' : 'open';
  };

  /** Only who confirmed the invited phone reads or answers. */
  const verified = (token: string) => {
    const found = lookUp(token);
    if (!found || stateOf(token) !== 'open') throw new AppError('notFound');
    if (!isVerified(token)) throw new AppError('forbidden', 'unverified');
    return found;
  };

  return {
    async resolve(token) {
      const state = stateOf(token);
      if (state !== 'open') return { state };
      return { state, phoneEnding: phoneOf(token)?.slice(-4) ?? '', isVerified: isVerified(token) };
    },
    async requestCode(token, phone) {
      if (stateOf(token) !== 'open') throw new AppError('notFound');
      const codes = readCodes();
      const isInvited = phone === phoneOf(token);
      // Counted by link and phone: a mistyped number does not block the invited one.
      const key = `${token}:${phone}`;
      const issued = issueCode(codes[key] ?? NO_CODE, isInvited ? randomCode() : null, now());
      if (!issued.ok) throw new AppError('tooManyRequests');
      writeCodes({ ...codes, [key]: issued.value });
      return {
        waitSeconds: waitSeconds(issued.value, now()),
        ...(issued.value.code ? { demoCode: issued.value.code } : {}),
      };
    },
    async verify(token, phone, code) {
      if (stateOf(token) !== 'open') throw new AppError('notFound');
      const codes = readCodes();
      const key = `${token}:${phone}`;
      const { state, outcome } = checkCode(codes[key] ?? NO_CODE, code, now());
      writeCodes({ ...codes, [key]: state });
      if (outcome === 'ok' && phone === phoneOf(token)) session().setItem(proofKey(token), phone);
      return { outcome };
    },
    async summary(token) {
      return viewOfGuarantor(withExpiry(verified(token).record, today()));
    },
    async respond(token, seen, answer) {
      const { owner, record } = verified(token);
      const next = changed(
        viewOfGuarantor(record),
        seen,
        answer.type === 'accept'
          ? { type: 'acceptGuarantee', version: GUARANTOR_TERMS_VERSION }
          : { type: 'declineGuarantee', ...(answer.reason ? { reason: answer.reason } : {}) },
      );
      const saved = keepingHidden(record, mergeGuarantor(viewOfOwner(record), next));
      writeAgreements(
        storage(),
        owner,
        readAgreements(storage(), owner).map((current) => (current.folio === record.folio ? saved : current)),
      );
      return viewOfGuarantor(saved);
    },
    async account(token) {
      verified(token);
      return { phone: phoneOf(token) ?? '', proof: token };
    },
  };
}
