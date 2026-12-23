'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { Notice } from '@/shared/ui/notice';
import { PAYMENT_METHOD_LABELS } from '../domain/labels';
import { canPayFee, feeTotalCents } from '../domain/rules';
import type { Agreement, PaymentMethod } from '../domain/types';
import { FeeBreakdown } from './fee-breakdown';
import type { AgreementAction } from './use-agreement-action';

export function ServicePaymentCard({ agreement, action }: { agreement: Agreement; action: AgreementAction }) {
  const [method, setMethod] = useState<PaymentMethod>('card');
  const { feePaidWith } = agreement.progress;
  const hasFee = feeTotalCents(agreement) > 0;
  return (
    <Card title="2. Pago del servicio" description="No incluye el préstamo, los intereses ni las cuotas.">
      <div className="space-y-5">
        <FeeBreakdown
          principalCents={agreement.quote.terms.principalCents}
          safeguards={agreement.safeguards}
        />
        {feePaidWith ? (
          <Notice tone="success">
            Pago simulado con {PAYMENT_METHOD_LABELS[feePaidWith].toLowerCase()}.
          </Notice>
        ) : null}
        {hasFee && !feePaidWith ? (
          <>
            <ChoiceGroup
              legend="Forma de pago"
              name="payment-method"
              options={PAYMENT_METHOD_LABELS}
              selected={method}
              onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            />
            <Button
              disabled={!canPayFee(agreement)}
              isLoading={action.isRunning('payFee')}
              onClick={() => action.run({ type: 'payFee', method }, { success: 'Pago simulado registrado.' })}
            >
              Simular pago
            </Button>
            <p className="text-sm text-muted">
              {canPayFee(agreement)
                ? 'No se piden datos bancarios ni se cobra nada.'
                : 'Completa primero la documentación.'}
            </p>
          </>
        ) : null}
      </div>
    </Card>
  );
}
