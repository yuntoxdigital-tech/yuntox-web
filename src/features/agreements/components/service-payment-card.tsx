'use client';

import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { canPayFee, feeTotalCents } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { FeeBreakdown } from './fee-breakdown';
import type { AgreementAction } from './use-agreement-action';

/** No payment provider is connected, so the step says that nothing is charged. */
export function ServicePaymentCard({ agreement, action }: { agreement: Agreement; action: AgreementAction }) {
  const isSettled = agreement.progress.feePaidWith !== null;
  const hasFee = feeTotalCents(agreement) > 0;
  return (
    <Card title="2. Pago del servicio" description="No incluye el préstamo, los intereses ni las cuotas.">
      <div className="space-y-5">
        <FeeBreakdown
          principalCents={agreement.quote.terms.principalCents}
          safeguards={agreement.safeguards}
        />
        {isSettled ? <Notice tone="success">Continuaste sin cobro.</Notice> : null}
        {hasFee && !isSettled ? (
          <>
            <Button
              disabled={!canPayFee(agreement)}
              isLoading={action.isRunning('payFee')}
              onClick={() =>
                action.run(
                  { type: 'payFee', method: 'waived' },
                  { success: 'Puedes continuar con las firmas.' },
                )
              }
            >
              Continuar sin cobro
            </Button>
            <p className="text-sm text-muted">
              {canPayFee(agreement)
                ? 'El pago en línea todavía no está activo: no se te cobrará nada.'
                : 'Completa primero la documentación.'}
            </p>
          </>
        ) : null}
      </div>
    </Card>
  );
}
