import type { SigningSession } from '@/shared/domain/signing';
import { businessDate, type IsoDate } from '@/shared/lib/dates';
import { isDocumentPrepared, isFullySigned, paymentDueOn } from './rules';
import type { Agreement } from './types';

/**
 * Last day to sign the prepared documents, or null when nothing is waiting for signatures. It is the same day as
 * the last one to pay: the formalization is completed within that time from the acceptance.
 */
export function signingDueOn(agreement: Agreement): IsoDate | null {
  if (agreement.status !== 'accepted' || !isDocumentPrepared(agreement) || isFullySigned(agreement))
    return null;
  return paymentDueOn(agreement);
}
export function isSigningOverdue(agreement: Agreement, today: IsoDate): boolean {
  const due = signingDueOn(agreement);
  return due !== null && today > due;
}

/**
 * Whether the time to sign ran out, given what the signing provider says now: the web may learn late about
 * signatures made in time, so it cannot be told from dates alone. A signature without a date counts as in time.
 */
export function isSigningLapsed(agreement: Agreement, session: SigningSession, today: IsoDate): boolean {
  const due = signingDueOn(agreement);
  if (due === null || today <= due) return false;
  const isComplete = session.documents.every(({ signers }) =>
    signers.every(
      ({ hasSigned, signedAt }) => hasSigned && (!signedAt || businessDate(new Date(signedAt)) <= due),
    ),
  );
  return !isComplete;
}
