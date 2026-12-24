'use client';

import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { PARTY_LABELS } from '../domain/labels';
import { isFullySigned, requiredSignatures } from '../domain/rules';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

export interface SignatureStepProps {
  agreement: Agreement;
  action: AgreementAction;
}

/** Read only: people sign with the provider, never here. */
export function SignaturesCard({ agreement }: Pick<SignatureStepProps, 'agreement'>) {
  const parties = requiredSignatures(agreement);
  const { signatures } = agreement.progress;
  return (
    <Card title="3. Firmas">
      {parties.length === 0 ? (
        <p className="text-sm text-muted">El nivel básico no requiere firma electrónica.</p>
      ) : (
        <div className="space-y-4">
          <ul className="divide-y divide-line">
            {parties.map((party) => (
              <li key={party} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p className="font-semibold">
                  {party === 'counterparty' ? agreement.counterpartyName : PARTY_LABELS[party]}
                </p>
                {signatures.includes(party) ? (
                  <Badge tone="success">Firmado</Badge>
                ) : (
                  <span className="text-sm text-muted">Pendiente</span>
                )}
              </li>
            ))}
          </ul>
          {isFullySigned(agreement) ? null : (
            <Notice tone="warning">La firma electrónica no está disponible en este momento.</Notice>
          )}
        </div>
      )}
    </Card>
  );
}
