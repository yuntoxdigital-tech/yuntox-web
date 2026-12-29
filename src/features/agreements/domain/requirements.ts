import { businessDate, type IsoDate } from '@/shared/lib/dates';
import { isInvitationExpired, isVerifiedWhenSigning, needsGuarantor, requiredEvidence } from './rules';
import { ofKind, SAFEGUARDS, type SafeguardId } from './safeguards';
import type { Agreement } from './types';

interface Requirement {
  id: string;
  label: string;
  status: string;
  isDone?: boolean;
}

/** The three states of a requirement. */
export type DocumentStatus = 'pending' | 'uploaded' | 'rejected';

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  pending: 'Pendiente',
  uploaded: 'Cargado',
  rejected: 'Rechazado',
};

export function documentStatus({ progress }: Agreement, id: SafeguardId): DocumentStatus {
  // `verifiedEvidence` only comes from agreements saved while a document could be approved.
  if (progress.submittedEvidence.includes(id) || progress.verifiedEvidence.includes(id)) return 'uploaded';
  return rejectionOf(progress, id) === undefined ? 'pending' : 'rejected';
}

export const rejectionOf = ({ rejections }: Agreement['progress'], id: SafeguardId): string | undefined =>
  rejections?.find(({ safeguard }) => safeguard === id)?.reason;

function evidenceRequirements(agreement: Agreement): Requirement[] {
  const verifiedWhenSigning = ofKind(agreement.safeguards, 'evidence')
    .filter((id) => isVerifiedWhenSigning(agreement, id))
    .map((id) => ({ id, label: SAFEGUARDS[id].label, status: 'Se verifica con DIGID al firmar' }));
  const asked = requiredEvidence(agreement).map((id) => {
    const status = documentStatus(agreement, id);
    const reason = rejectionOf(agreement.progress, id);
    return {
      id,
      label: SAFEGUARDS[id].label,
      status: reason ? `Rechazado: ${reason}` : DOCUMENT_STATUS_LABELS[status],
      isDone: status === 'uploaded',
    };
  });
  return [...verifiedWhenSigning, ...asked];
}

/** The documents that the payment is waiting for, named as in "contrato y pagaré". */
export function signedDocumentNames({ safeguards }: Agreement): string {
  const names = { loanContract: 'contrato', promissoryNote: 'pagaré' } as const;
  return ofKind(safeguards, 'document')
    .map((id) => names[id as keyof typeof names])
    .join(' y ');
}

/** The states of the guarantor. */
export const GUARANTOR_STATUS = {
  pending: 'Capturado',
  invited: 'Invitado',
  accepted: 'Aceptó',
  confirmed: 'Aceptó',
  declined: 'Rechazó',
} as const;

/** The one state of the guarantor, the same on every screen. */
export function guarantorStatus(agreement: Agreement, today: IsoDate = businessDate()): string {
  const { guarantor, signatures } = agreement.progress;
  // Who signed and took its data back is waited for again.
  if (signatures.includes('guarantor') && guarantor === 'confirmed') return 'Firmó';
  // There is nothing captured until somebody writes who the guarantor is.
  if (guarantor === 'pending' && !agreement.guarantorContact) return 'Pendiente';
  return isInvitationExpired(agreement, today) ? 'Vencida' : GUARANTOR_STATUS[guarantor];
}

function guarantorRequirement(agreement: Agreement): Requirement[] {
  if (!needsGuarantor(agreement)) return [];
  return [
    {
      id: 'guarantor',
      label: SAFEGUARDS.guarantor.label,
      status: guarantorStatus(agreement),
      isDone: agreement.progress.guarantor === 'confirmed',
    },
  ];
}

/** What is needed before paying and signing, done or not. */
export const requirementsOf = (agreement: Agreement): Requirement[] => [
  ...evidenceRequirements(agreement),
  ...guarantorRequirement(agreement),
];
