'use client';

import { businessDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { canConfirmDisbursement } from '../domain/rules';
import { viewOf } from '../domain/stage';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

/** The borrower confirms that the money arrived. */
export function DisbursementStep({ agreement, action }: { agreement: Agreement; action: AgreementAction }) {
  if (!canConfirmDisbursement(agreement)) return null;
  const confirm = () => action.run({ type: 'confirmDisbursement' }, { success: 'Entrega registrada.' });
  if (viewOf(agreement, businessDate()).action === 'confirmDisbursement')
    return (
      <Button fullWidth isLoading={action.isPending} onClick={confirm}>
        Confirmar que recibí el dinero
      </Button>
    );
  // Demo aid while the borrower has no account: who lends registers the answer.
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Cuando la otra persona confirme que lo recibió, regístralo aquí.</p>
      <Button variant="secondary" isLoading={action.isPending} onClick={confirm}>
        Registrar que confirmó haberlo recibido
      </Button>
    </div>
  );
}
