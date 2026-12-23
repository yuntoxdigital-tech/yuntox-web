'use client';

import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import type { AgreementCommand } from '../domain/lifecycle';
import { needsGuarantor, requiredEvidence } from '../domain/rules';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

interface Requirement {
  id: string;
  label: string;
  status: string;
  /** Missing once the requirement is complete. */
  next?: { label: string; command: AgreementCommand };
}

function evidenceRequirements(agreement: Agreement): Requirement[] {
  const { submittedEvidence, verifiedEvidence } = agreement.progress;
  return requiredEvidence(agreement).map((id) => {
    const { label } = SAFEGUARDS[id];
    if (verifiedEvidence.includes(id)) return { id, label, status: 'Validado' };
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
          status: 'Falta invitarlo',
          next: { label: 'Invitar aval', command: { type: 'inviteGuarantor' } },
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
      return [{ ...base, status: 'Aceptó participar' }];
  }
}

export function RequirementsCard({ agreement, action }: { agreement: Agreement; action: AgreementAction }) {
  const requirements = [...evidenceRequirements(agreement), ...guarantorRequirement(agreement)];
  return (
    <Card
      title="1. Documentación y respaldos"
      description="Solo muestras ficticias: no se guarda ningún archivo."
    >
      {requirements.length === 0 ? (
        <p className="text-sm text-muted">No se eligieron requisitos.</p>
      ) : (
        <ul className="divide-y divide-line">
          {requirements.map(({ id, label, status, next }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-bold">{label}</p>
                <p className="text-sm text-muted">{status}</p>
              </div>
              {next ? (
                <Button
                  variant="secondary"
                  disabled={action.isPending}
                  onClick={() => action.run(next.command)}
                >
                  {next.label}
                </Button>
              ) : (
                <Badge tone="success">Listo</Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
