import type { CommandContext } from '../domain/lifecycle';
import { businessDate } from '@/shared/lib/dates';
import { AppError } from '@/shared/http/app-error';
import { applyCommand, createDraft, type AgreementCommand } from '../domain/lifecycle';
import { asParty, fromCounterparty, mergeGuarantor } from '../domain/participation';
import type { AgreementRepository } from '../domain/repository';
import type { Agreement, AgreementSnapshot } from '../domain/types';
import {
  backedBy,
  nextFolio,
  readAgreements,
  sharedWith,
  viewOfGuarantor,
  viewOfOwner,
  viewOfParticipant,
  writeAgreements,
  type DemoStorage,
  type SavedAgreement,
} from './demo-agreement-store';

export { hasOutdatedAgreements } from './demo-agreement-store';

const keepsIdentity = ({ type }: AgreementCommand): boolean =>
  type === 'submitEvidence' || type === 'submitGuarantorProof';

/** The change that a command makes on what the person saw, or the reason it cannot be made. */
export function changed(
  current: Agreement,
  seen: AgreementSnapshot,
  command: AgreementCommand,
  context: CommandContext = {},
): Agreement {
  // Registered from another tab: saying only that something changed would invite to register it again.
  if (command.type === 'registerPayment' && command.installmentNumber <= current.progress.paidInstallments)
    throw new AppError('conflict', 'installment-registered');
  if (current.version !== seen.version || current.updatedAt !== seen.updatedAt)
    throw new AppError('conflict', 'stale-version');
  const result = applyCommand(current, command, new Date().toISOString(), context);
  if (!result.ok) {
    if (result.error === 'partyPhone') throw new AppError('validation', 'party-phone');
    throw new AppError('conflict', 'command-not-allowed');
  }
  return result.value;
}

/** What an account never received is kept as it was when its change is saved. */
export const keepingHidden = (record: SavedAgreement, next: Agreement): SavedAgreement => ({
  ...next,
  progress: { ...record.progress, ...next.progress },
  participant: record.participant,
});

interface Access {
  /** The account that keeps the record. */
  owner: string;
  asRead: (record: SavedAgreement) => Agreement;
  /** Puts what was done on what was read back on the record. */
  merge: (record: SavedAgreement, next: Agreement) => Agreement;
}

/** Whose record an account writes on, and as what: its own, as the other party or as the guarantor. */
function accessTo(storage: DemoStorage, me: string, folio: string): Access {
  const isSame = (item: { folio: string }) => item.folio === folio;
  if (readAgreements(storage, me).some(isSame))
    return { owner: me, asRead: viewOfOwner, merge: (_, next) => next };
  const shared = sharedWith(storage, me).find(({ record }) => isSame(record));
  if (shared) return { owner: shared.owner, asRead: viewOfParticipant, merge: fromCounterparty };
  const backed = backedBy(storage, me).find(({ record }) => isSame(record));
  if (!backed) throw new AppError('notFound');
  return {
    owner: backed.owner,
    asRead: viewOfGuarantor,
    merge: (record, next) => mergeGuarantor(viewOfOwner(record), next),
  };
}

/** Browser storage for fictional data: not encrypted, not shared between devices. */
export function createDemoAgreementRepository(
  storage: () => DemoStorage,
  account: () => string,
  /** Whether who is signed in authorizes the use of identity data right now. */
  hasConsent: () => boolean = () => true,
): AgreementRepository {
  const foliosByKey = new Map<string, string>();

  /** Its own agreements and, of other accounts, only the ones it answered or backs. */
  const list = (): Agreement[] => {
    // Outside the store: an account that is not the expected one is not a storage failure.
    const me = account();
    return [
      ...readAgreements(storage(), me).map((record) => asParty(viewOfOwner(record))),
      ...sharedWith(storage(), me).map(({ record }) => viewOfParticipant(record)),
      ...backedBy(storage(), me).map(({ record }) => viewOfGuarantor(record)),
    ];
  };

  const find = (folio: string): Agreement => {
    const agreement = list().find((candidate) => candidate.folio === folio);
    if (!agreement) throw new AppError('notFound');
    return agreement;
  };

  return {
    async list() {
      return list().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async get(folio) {
      return find(folio);
    },
    async create(input, idempotencyKey) {
      const me = account();
      const mine = readAgreements(storage(), me);
      const existing = mine.find(({ folio }) => folio === foliosByKey.get(idempotencyKey));
      if (existing) return asParty(viewOfOwner(existing));
      const now = new Date();
      const agreement = createDraft(
        nextFolio(storage(), businessDate(now).slice(0, 4)),
        input,
        now.toISOString(),
      );
      writeAgreements(storage(), me, [...mine, agreement]);
      foliosByKey.set(idempotencyKey, agreement.folio);
      return agreement;
    },
    async execute(seen, command) {
      const me = account();
      // Checked when writing: a screen opened before the consent was withdrawn still shows its controls.
      if (keepsIdentity(command) && !hasConsent()) throw new AppError('forbidden', 'identity-consent');
      const isSame = ({ folio }: { folio: string }) => folio === seen.folio;
      const { owner, asRead, merge } = accessTo(storage(), me, seen.folio);
      const records = readAgreements(storage(), owner);
      const record = records.find(isSame);
      if (!record) throw new AppError('notFound');
      // Accounts of the demo are phone numbers.
      const phones = record.participant ? [owner, record.participant] : [owner];
      const next = changed(asRead(record), seen, command, { partyPhones: phones, stored: record });
      const saved = keepingHidden(record, merge(record, next));
      writeAgreements(
        storage(),
        owner,
        records.map((current) => (isSame(current) ? saved : current)),
      );
      return owner === me ? asParty(next) : asRead(saved);
    },
  };
}
