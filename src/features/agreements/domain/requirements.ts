import type { AgreementCommand } from './lifecycle';
import { canInviteGuarantor, needsGuarantor, requiredEvidence } from './rules';
import { SAFEGUARDS } from './safeguards';
import type { Agreement } from './types';

interface Requirement {
  id: string;
  label: string;
  status: string;
  isDone?: boolean;
  next?: { label: string; command: AgreementCommand };
}

function evidenceRequirements(agreement: Agreement): Requirement[] {
  const { submittedEvidence, verifiedEvidence } = agreement.progress;
  return requiredEvidence(agreement).map((id) => {
    const { label } = SAFEGUARDS[id];
    if (verifiedEvidence.includes(id)) return { id, label, status: 'Validado', isDone: true };
    return submittedEvidence.includes(id)
      ? {
          id,
          label,
          status: 'Muestra adjunta, falta validarla',
          next: { label: 'Simular validación', command: { type: 'verifyEvidence', safeguard: id } },
        }
      : {
          id,
          label,
          status: 'Falta adjuntar una muestra',
          next: { label: 'Adjuntar muestra', command: { type: 'submitEvidence', safeguard: id } },
        };
  });
}

function guarantorRequirement(agreement: Agreement): Requirement[] {
  if (!needsGuarantor(agreement)) return [];
  const base = { id: 'guarantor', label: SAFEGUARDS.guarantor.label };
  switch (agreement.progress.guarantor) {
    case 'pending':
      return [
        {
          ...base,
          ...(canInviteGuarantor(agreement)
            ? {
                status: 'Falta invitarlo',
                next: { label: 'Invitar aval', command: { type: 'inviteGuarantor' } },
              }
            : { status: 'Se invita después del pago del servicio' }),
        },
      ];
    case 'invited':
      return [
        {
          ...base,
          status: 'Invitación enviada',
          next: { label: 'Simular aceptación', command: { type: 'confirmGuarantor' } },
        },
      ];
    case 'confirmed':
      return [{ ...base, status: 'Aceptó participar', isDone: true }];
  }
}

/** What is needed before paying and signing, done or not, with the next step of each one. */
export const requirementsOf = (agreement: Agreement): Requirement[] => [
  ...evidenceRequirements(agreement),
  ...guarantorRequirement(agreement),
];
