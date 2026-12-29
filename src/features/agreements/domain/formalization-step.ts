import type { IsoDate } from '@/shared/lib/dates';
import {
  canFormalize,
  canManageGuarantor,
  canSign,
  canSubmitDocuments,
  isDocumentsComplete,
  isFeeSettled,
  isGuarantorGone,
  isOwner,
  ownPartyOf,
} from './rules';
import type { Agreement } from './types';

export type FormalizationStepId =
  'documents' | 'payment' | 'guarantor' | 'signatures' | 'formalize' | 'waiting';

/** The one thing this person does next, which takes the only main button of the screen. */
export function formalizationStep(agreement: Agreement, today: IsoDate): FormalizationStepId {
  if (canSubmitDocuments(agreement) && !isDocumentsComplete(agreement)) return 'documents';
  if (isOwner(agreement) && !isFeeSettled(agreement) && !agreement.progress.paymentPending) return 'payment';
  if (canManageGuarantor(agreement) && isGuarantorGone(agreement, today)) return 'guarantor';
  if (canSign(agreement, ownPartyOf(agreement))) return 'signatures';
  return canFormalize(agreement) ? 'formalize' : 'waiting';
}
