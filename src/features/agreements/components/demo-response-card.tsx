'use client';

import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { nounOf } from '../domain/noun';
import type { Agreement } from '../domain/types';
import { FirstPaymentPastNotice } from './first-payment-past-notice';
import { useAgreementAction } from './use-agreement-action';

/** Demo aid only: stands in for the other person while nobody answered from another account. */
export function DemoResponseCard({ agreement }: { agreement: Agreement }) {
  const action = useAgreementAction(agreement);
  const noun = nounOf(agreement);
  return (
    <Card
      title="Ayuda de demostración: simular la respuesta"
      description={`Solo para probar. Para una respuesta real, comparte la ${noun} y ábrela con otra cuenta.`}
    >
      <div className="space-y-3">
        <FirstPaymentPastNotice quote={agreement.quote} />
        <ButtonLink href={ROUTES.counterparty(agreement.folio)} variant="secondary" fullWidth>
          Abrir vista de la contraparte
        </ButtonLink>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('accept')}
          onClick={() => action.run({ type: 'accept' }, { success: 'La contraparte aceptó.' })}
        >
          Aceptar {noun}
        </Button>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('requestAdjustments')}
          onClick={() =>
            action.run({ type: 'requestAdjustments' }, { success: 'La contraparte pidió ajustes.' })
          }
        >
          Solicitar ajustes
        </Button>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('decline')}
          onClick={() => action.run({ type: 'decline' }, { success: 'La contraparte no aceptó.' })}
        >
          Rechazar
        </Button>
      </div>
    </Card>
  );
}
