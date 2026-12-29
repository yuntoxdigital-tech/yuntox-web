import { z } from 'zod';

/**
 * Change the version and the date of a document when its text changes: whoever accepted an earlier one is asked
 * again. `adult` is the statement of being 18 or older.
 */
export const LEGAL_DOCUMENTS = {
  terms: { version: '0.2', date: '2026-12-29' },
  privacy: { version: '0.1', date: '2026-12-28' },
  identity: { version: '0.1', date: '2026-12-28' },
  adult: { version: '1', date: '2026-12-28' },
} as const;

export type LegalDocumentId = keyof typeof LEGAL_DOCUMENTS;

/** Asked of everybody before anything of the account opens. */
export const GENERAL_DOCUMENTS = ['terms', 'privacy'] as const;

export const consentRecordSchema = z.object({
  // Any text: a document this version does not know must not break the history, and it counts for nothing.
  document: z.string(),
  version: z.string(),
  acceptedAt: z.iso.datetime({ offset: true }),
  /** Withdrawn consents stay in the history. */
  revokedAt: z.iso.datetime({ offset: true }).nullish(),
});
export type ConsentRecord = z.infer<typeof consentRecordSchema>;

/** The record of the current version of a document, when there is one that was not withdrawn. */
export const currentConsent = (
  records: ConsentRecord[],
  document: LegalDocumentId,
): ConsentRecord | undefined =>
  records.find(
    (record) =>
      record.document === document &&
      record.version === LEGAL_DOCUMENTS[document].version &&
      !record.revokedAt,
  );

export const pendingConsents = (
  records: ConsentRecord[],
  documents: readonly LegalDocumentId[],
): LegalDocumentId[] => documents.filter((document) => !currentConsent(records, document));

export interface ConsentRepository {
  load(signal?: AbortSignal): Promise<ConsentRecord[]>;
  /** Records the current version of each document and answers with the whole history. */
  accept(documents: readonly LegalDocumentId[]): Promise<ConsentRecord[]>;
  /** Marks the consents to a document as withdrawn today and answers with the whole history. */
  revoke(document: LegalDocumentId): Promise<ConsentRecord[]>;
}

export const demoConsentKey = (account: string): string => `yuntox.consent.${account}`;

/** Demo only: what the API checks again before keeping anything that shows who a person is. */
export function hasDemoIdentityConsent(storage: Pick<Storage, 'getItem'>, account: string): boolean {
  try {
    const stored = storage.getItem(demoConsentKey(account)) ?? '[]';
    return Boolean(currentConsent(z.array(consentRecordSchema).parse(JSON.parse(stored)), 'identity'));
  } catch {
    return false;
  }
}
