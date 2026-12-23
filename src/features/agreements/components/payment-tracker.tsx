'use client';

import { useState } from 'react';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Notice } from '@/shared/ui/notice';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { canOperate, isNextInstallmentOverdue, isRunning, nextInstallment } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { useAgreementAction } from './use-agreement-action';

/** People can report a delay before the date, when the installment is not overdue yet. */
function installmentLabel(agreement: Agreement): string {
  if (agreement.status === 'late') return 'Cuota con atraso';
  return isNextInstallmentOverdue(agreement, businessDate()) ? 'Cuota vencida' : 'Próxima cuota';
}

export function PaymentTracker({ agreement }: { agreement: Agreement }) {
  const action = useAgreementAction(agreement);
  // Remembers which installment was asked for: if it gets registered after a timeout, the question closes
  // instead of moving on to the next one.
  const [confirmingNumber, setConfirmingNumber] = useState<number | null>(null);
  const closeConfirmation = () => setConfirmingNumber(null);
  const { status, progress, quote } = agreement;
  const next = nextInstallment(agreement);
  const total = quote.installments.length;
  const canAct = canOperate(agreement);

  return (
    <Card title="Seguimiento de pagos" description="Es un registro: YUNTOX no transfiere el dinero.">
      <div className="space-y-5">
        <ProgressBar
          label={`${progress.paidInstallments} de ${total} cuotas registradas`}
          value={progress.paidInstallments}
          max={total}
        />
        {status === 'late' ? (
          <Notice tone="error">Hay una cuota con atraso. No se han agregado penalizaciones.</Notice>
        ) : null}
        {status === 'settled' ? <Notice tone="success">El préstamo está liquidado.</Notice> : null}
        {status === 'formalized' && canAct ? (
          <Button
            isLoading={action.isPending}
            onClick={() => action.run({ type: 'confirmDisbursement' }, { success: 'Entrega registrada.' })}
          >
            Confirmar entrega del dinero
          </Button>
        ) : null}
        {next && isRunning(agreement) ? (
          <div className="space-y-4">
            <p>
              <span className="block text-sm text-muted">
                {installmentLabel(agreement)} · {formatDate(next.date)}
              </span>
              <strong className="text-2xl font-extrabold tabular-nums">
                {formatMoney(next.paymentCents)} MXN
              </strong>
            </p>
            {canAct ? (
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setConfirmingNumber(next.number)}>
                  Registrar cuota {next.number}
                </Button>
                <ConfirmDialog
                  isOpen={confirmingNumber === next.number}
                  title={`¿Registrar la cuota ${next.number}?`}
                  confirmLabel="Sí, registrar"
                  isPending={action.isRunning('registerPayment')}
                  onClose={closeConfirmation}
                  onConfirm={() =>
                    action.run(
                      { type: 'registerPayment', installmentNumber: next.number },
                      { success: `Cuota ${next.number} registrada.`, onDone: closeConfirmation },
                    )
                  }
                >
                  <p className="text-sm leading-relaxed text-muted">
                    Se marcará como pagada la cuota de {formatMoney(next.paymentCents)} MXN. Este registro no
                    se puede deshacer.
                  </p>
                </ConfirmDialog>
                {status === 'active' ? (
                  <Button
                    variant="secondary"
                    isLoading={action.isRunning('markLate')}
                    onClick={() => action.run({ type: 'markLate' })}
                  >
                    Marcar con atraso
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
