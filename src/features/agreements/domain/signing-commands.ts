import type { SigningParty } from '@/shared/domain/signing';
import { businessDate } from '@/shared/lib/dates';
import * as rules from './rules';
import { isSigningOverdue } from './signing-deadline';
import type { Agreement } from './types';

export type SigningCommand =
  /** `signedAt` is the date of the signing provider; without it the moment of recording counts. */
  | { type: 'sign'; party: SigningParty; signedAt?: string | undefined }
  /** The signing provider has a document to sign, or the one it had ended without everybody signing. */
  | { type: 'prepareDocuments'; document: string }
  | { type: 'voidDocuments' }
  /** The time to sign ran out. Recorded only after asking the signing provider. */
  | { type: 'expireSigning' };

type Handler<Type extends SigningCommand['type']> = (
  agreement: Agreement,
  command: Extract<SigningCommand, { type: Type }>,
  now: string,
) => Partial<Agreement> | null;

const withSignatures = (
  { progress }: Agreement,
  document: string | undefined,
  signatures: SigningParty[],
): Partial<Agreement> => ({ progress: { ...progress, document, signatures } });

export const SIGNING_HANDLERS: { [Type in SigningCommand['type']]: Handler<Type> } = {
  sign: (agreement, { party }) =>
    rules.canSign(agreement, party)
      ? withSignatures(agreement, agreement.progress.document, [...agreement.progress.signatures, party])
      : null,
  prepareDocuments: (agreement, { document }) =>
    rules.canPrepareDocuments(agreement) && agreement.progress.document !== document
      ? withSignatures(agreement, document, [])
      : null,
  voidDocuments: (agreement) =>
    agreement.status === 'accepted' && rules.isDocumentPrepared(agreement)
      ? withSignatures(agreement, undefined, [])
      : null,
  // Closed as the other automatic cancellation: the formalization was not completed in time.
  expireSigning: (agreement, _, now) =>
    isSigningOverdue(agreement, businessDate(new Date(now)))
      ? { status: 'cancelled', closingReason: 'unpaid' }
      : null,
};
