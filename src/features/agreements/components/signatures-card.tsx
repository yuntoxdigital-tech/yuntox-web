'use client';

import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { PARTY_LABELS } from '../domain/labels';
import { canSign, requiredSignatures } from '../domain/rules';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

export interface SignatureStepProps {
  agreement: Agreement;
  action: AgreementAction;
}

export function SignaturesCard({ agreement, action }: SignatureStepProps) {
  const parties = requiredSignatures(agreement);
  return (
    <Card
      title="3. Firmas"
      description="Se habilitan al completar la documentación, el pago y la participación del aval, si lo hay."
    >
      {parties.length === 0 ? (
        <p className="text-sm text-muted">El nivel básico no requiere firma electrónica.</p>
      ) : (
        <ul className="divide-y divide-line">
          {parties.map((party) => (
            <li key={party} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p className="font-semibold">
                {party === 'counterparty' ? agreement.counterpartyName : PARTY_LABELS[party]}
              </p>
              {agreement.progress.signatures.includes(party) ? (
                <Badge tone="success">Firmado</Badge>
              ) : (
                <Button
                  variant="secondary"
                  disabled={!canSign(agreement, party) || action.isPending}
                  onClick={() => action.run({ type: 'sign', party })}
                >
                  Simular firma
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
