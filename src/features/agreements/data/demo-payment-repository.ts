import { z } from 'zod';
import { AppError } from '@/shared/http/app-error';
import { businessDate } from '@/shared/lib/dates';
import { formalizationFee } from '../domain/formalization-fee';
import { applyCommand, type AgreementCommand } from '../domain/lifecycle';
import { paymentStateOf, type PaymentRepository } from '../domain/payment';
import { feeTotalCents, paymentDueOn } from '../domain/rules';
import { createToken } from '../domain/share-link';
import { keepingHidden } from './demo-agreement-repository';
import { readAgreements, viewOfOwner, writeAgreements, type DemoStorage } from './demo-agreement-store';

const KEY = 'yuntox.payment-links';
export const RESEND_WAIT_MS = 60_000;

const storedSchema = z.array(
  z.object({ token: z.string(), account: z.string(), folio: z.string(), sentAt: z.number().optional() }),
);
type StoredLink = z.infer<typeof storedSchema>[number];

/** What the simulated provider page can answer. A transfer is first started and later confirmed. */
export type SimulatedOutcome = 'paid' | 'processing' | 'failed';

const OUTCOME_COMMANDS: Record<SimulatedOutcome, AgreementCommand> = {
  paid: { type: 'payFee', method: 'card' },
  processing: { type: 'startPayment' },
  failed: { type: 'failPayment' },
};

export interface DemoPaymentRepository extends PaymentRepository {
  settle(token: string, outcome: SimulatedOutcome): Promise<void>;
}

/** Links of this browser only, and no email is ever sent. */
export function createDemoPaymentRepository(
  storage: () => DemoStorage,
  account: () => string,
  now: () => number = Date.now,
): DemoPaymentRepository {
  const read = (): StoredLink[] => {
    try {
      return storedSchema.parse(JSON.parse(storage().getItem(KEY) ?? '[]'));
    } catch {
      throw new AppError('storage');
    }
  };
  const write = (links: StoredLink[]) => {
    try {
      storage().setItem(KEY, JSON.stringify(links));
    } catch {
      throw new AppError('storage');
    }
  };
  const today = () => businessDate(new Date(now()));
  const lookUp = (token: string) => {
    const link = read().find((candidate) => candidate.token === token);
    const records = link ? readAgreements(storage(), link.account) : [];
    const record = records.find(({ folio }) => folio === link?.folio);
    return link && record ? { link, records, record } : null;
  };

  /** The link of an own agreement that has something to pay, made the first time. */
  const ownLink = (folio: string): StoredLink => {
    const me = account();
    const record = readAgreements(storage(), me).find((candidate) => candidate.folio === folio);
    if (!record || feeTotalCents(record) === 0) throw new AppError('notFound');
    const links = read();
    const kept = links.find((link) => link.account === me && link.folio === folio);
    if (kept) return kept;
    const link = { token: createToken(), account: me, folio };
    write([...links, link]);
    return link;
  };
  const shown = ({ token, sentAt }: StoredLink) => ({
    token,
    ...(sentAt ? { resendAvailableAt: new Date(sentAt + RESEND_WAIT_MS).toISOString() } : {}),
  });

  return {
    async resolve(token) {
      const found = lookUp(token);
      const state = paymentStateOf(found?.record, today());
      if (!found || state === 'invalid') return { state: 'invalid' };
      const { record } = found;
      const due = paymentDueOn(record);
      return {
        state,
        folio: record.folio,
        fee: formalizationFee(record.quote.terms.principalCents),
        ...(due ? { dueOn: due } : {}),
      };
    },
    async checkout(token) {
      if (paymentStateOf(lookUp(token)?.record, today()) !== 'pending')
        throw new AppError('conflict', 'not-payable');
      return { checkoutUrl: `/pay/${token}/checkout` };
    },
    async settle(token, outcome) {
      const found = lookUp(token);
      if (!found) throw new AppError('notFound');
      const { link, records, record } = found;
      // The same rules as any change: what was paid or closed cannot be paid.
      const result = applyCommand(
        viewOfOwner(record),
        OUTCOME_COMMANDS[outcome],
        new Date(now()).toISOString(),
      );
      if (!result.ok) throw new AppError('conflict', 'not-payable');
      writeAgreements(
        storage(),
        link.account,
        records.map((current) =>
          current.folio === record.folio ? keepingHidden(record, result.value) : current,
        ),
      );
    },
    async linkOf(folio) {
      return shown(ownLink(folio));
    },
    async resendEmail(folio) {
      const link = ownLink(folio);
      if (link.sentAt && now() < link.sentAt + RESEND_WAIT_MS) throw new AppError('tooManyRequests');
      const sent = { ...link, sentAt: now() };
      write(read().map((current) => (current.token === link.token ? sent : current)));
      return shown(sent);
    },
  };
}
