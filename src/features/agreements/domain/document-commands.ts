import { MAX_REASON_LENGTH, referencesSchema, type DocumentFile, type PersonalReference } from './documents';
import * as rules from './rules';
import type { SafeguardId } from './safeguards';
import type { Agreement, AgreementProgress } from './types';

export type DocumentCommand =
  | { type: 'submitEvidence'; safeguard: SafeguardId; file?: DocumentFile; references?: PersonalReference[] }
  | { type: 'rejectEvidence'; safeguard: SafeguardId; reason: string }
  /** Takes back what was delivered, as when the consent to use it is withdrawn. */
  | { type: 'withdrawEvidence'; safeguard: SafeguardId };

type Handler<Type extends DocumentCommand['type']> = (
  agreement: Agreement,
  command: Extract<DocumentCommand, { type: Type }>,
) => Partial<Agreement> | null;

/** Everything known about one requirement, gone, so that the new state starts clean. */
function without(progress: AgreementProgress, safeguard: SafeguardId): AgreementProgress {
  const other = (item: { safeguard: SafeguardId }) => item.safeguard !== safeguard;
  return {
    ...progress,
    submittedEvidence: progress.submittedEvidence.filter((id) => id !== safeguard),
    verifiedEvidence: progress.verifiedEvidence.filter((id) => id !== safeguard),
    files: (progress.files ?? []).filter(other),
    rejections: (progress.rejections ?? []).filter(other),
    ...(safeguard === 'personalReferences' ? { references: undefined } : {}),
  };
}

export const DOCUMENT_HANDLERS: { [Type in DocumentCommand['type']]: Handler<Type> } = {
  submitEvidence: (agreement, { safeguard, file, references }) => {
    const isAsked = rules.requiredEvidence(agreement).includes(safeguard);
    const contacts = safeguard === 'personalReferences' ? referencesSchema.safeParse(references) : null;
    if (!rules.canSubmitDocuments(agreement) || !isAsked || contacts?.success === false) return null;
    const clean = without(agreement.progress, safeguard);
    return {
      progress: {
        ...clean,
        submittedEvidence: [...clean.submittedEvidence, safeguard],
        ...(file ? { files: [...(clean.files ?? []), { ...file, safeguard }] } : {}),
        ...(contacts ? { references: contacts.data } : {}),
      },
    };
  },
  rejectEvidence: (agreement, { safeguard, reason }) => {
    const text = reason.trim();
    const isValid = text.length > 0 && text.length <= MAX_REASON_LENGTH;
    if (!rules.canReviewDocuments(agreement) || !rules.isDelivered(agreement, safeguard) || !isValid)
      return null;
    const clean = without(agreement.progress, safeguard);
    return {
      progress: { ...clean, rejections: [...(clean.rejections ?? []), { safeguard, reason: text }] },
    };
  },
  withdrawEvidence: (agreement, { safeguard }) => {
    if (!rules.canForgetEvidence(agreement) || !rules.holdsEvidence(agreement, safeguard)) return null;
    return { progress: without(agreement.progress, safeguard) };
  },
};
