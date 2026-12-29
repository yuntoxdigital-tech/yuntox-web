import { z } from 'zod';
import { AppError } from '@/shared/http/app-error';
import { isReinforced } from '../domain/safeguards';
import { asCounterparty, asGuarantor } from '../domain/participation';
import { agreementSchema, type Agreement } from '../domain/types';

export type DemoStorage = Pick<Storage, 'getItem' | 'setItem' | 'key' | 'length'>;

/** `participant` is the other account, the only one besides its owner that may read the agreement. */
export type SavedAgreement = Agreement & { participant?: string | undefined };

const savedSchema = agreementSchema
  // Everything saved in the browser before this field was started by the person.
  .extend({ isInitiator: z.boolean().default(true), participant: z.string().optional() })
  // An accepted trust agreement saved earlier is already active.
  .transform((saved): SavedAgreement =>
    saved.status === 'accepted' && !isReinforced(saved.safeguards) ? { ...saved, status: 'active' } : saved,
  );
const storedSchema = z.array(savedSchema);

/**
 * Earlier agreements read the rate as monthly. They stay where they are instead of being shown with another meaning.
 */
const PREFIX = 'yuntox.agreements.v5.';
const OUTDATED_PREFIX = 'yuntox.agreements.v4.';
const FIRST_FOLIO_NUMBER = 478;

export const hasOutdatedAgreements = (storage: Pick<Storage, 'getItem'>, account: string): boolean =>
  (storage.getItem(OUTDATED_PREFIX + account) ?? '[]') !== '[]';

export function readAgreements(storage: DemoStorage, account: string): SavedAgreement[] {
  try {
    return storedSchema.parse(JSON.parse(storage.getItem(PREFIX + account) ?? '[]'));
  } catch {
    // Failing here also prevents overwriting data that could not be read.
    throw new AppError('storage');
  }
}

export function writeAgreements(storage: DemoStorage, account: string, records: SavedAgreement[]): void {
  try {
    storage.setItem(PREFIX + account, JSON.stringify(records));
  } catch {
    throw new AppError('storage');
  }
}

const keysOf = (storage: DemoStorage): string[] =>
  Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? '');

/** As the account that owns it reads it, without saying who the other one is. */
export function viewOfOwner(record: SavedAgreement): Agreement {
  const view = { ...record };
  delete view.participant;
  return view;
}
export const viewOfParticipant = (record: SavedAgreement): Agreement => asCounterparty(viewOfOwner(record));

/** The records of every account, one that cannot be read left out. */
export function allAgreements(storage: DemoStorage) {
  return keysOf(storage)
    .filter((key) => key.startsWith(PREFIX))
    .flatMap((key) => {
      const owner = key.slice(PREFIX.length);
      try {
        return readAgreements(storage, owner).map((record) => ({ owner, record }));
      } catch {
        return [];
      }
    });
}

/** The records of other accounts that this one takes part in as a party. */
export const sharedWith = (storage: DemoStorage, account: string) =>
  allAgreements(storage).filter(({ owner, record }) => owner !== account && record.participant === account);

/**
 * The records that this account backs as guarantor: it confirmed its phone and accepted, and nobody else was
 * proposed since. Accounts of the demo are phone numbers.
 */
export const backedBy = (storage: DemoStorage, account: string) =>
  allAgreements(storage).filter(
    ({ owner, record }) =>
      owner !== account &&
      record.participant !== account &&
      record.guarantorContact?.whatsapp === account &&
      (record.progress.guarantor === 'accepted' || record.progress.guarantor === 'confirmed'),
  );

export const viewOfGuarantor = (record: SavedAgreement): Agreement => asGuarantor(viewOfOwner(record));

/**
 * Folios are never reused, because signing references are kept by folio. They are read from the raw text, so
 * lists of any version and account count.
 */
export function nextFolio(storage: DemoStorage, year: string): string {
  const prefix = `YTX-${year}-`;
  const numbers = keysOf(storage)
    .filter((key) => key.startsWith(PREFIX) || key.startsWith(OUTDATED_PREFIX))
    .flatMap((key) => [...(storage.getItem(key) ?? '').matchAll(/"folio":"([^"]+)"/g)])
    .flatMap(([, folio = '']) => (folio.startsWith(prefix) ? [Number(folio.slice(prefix.length))] : []));
  return prefix + String(Math.max(FIRST_FOLIO_NUMBER - 1, ...numbers) + 1).padStart(5, '0');
}
