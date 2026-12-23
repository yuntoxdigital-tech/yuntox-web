'use client';

import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import type { Agreement } from '../domain/types';
import { useAgreementAction } from './use-agreement-action';

/** Stands in for the other person, who has no account in the demo. */
export function DemoResponseCard({ agreement }: { agreement: Agreement }) {
  const action = useAgreementAction(agreement);
  return (
    <Card
      title="Simular la respuesta"
      description="Solo en la demostración: responde como si fueras la contraparte."
    >
      <div className="space-y-3">
        <ButtonLink href={ROUTES.counterparty(agreement.folio)} variant="secondary" fullWidth>
          Abrir vista de la contraparte
        </ButtonLink>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('accept')}
          onClick={() => action.run({ type: 'accept' }, { success: 'La contraparte aceptó (simulado).' })}
        >
          Aceptar propuesta
        </Button>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('requestAdjustments')}
          onClick={() =>
            action.run({ type: 'requestAdjustments' }, { success: 'Pidieron ajustes (simulado).' })
          }
        >
          Solicitar ajustes
        </Button>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('decline')}
          onClick={() =>
            action.run({ type: 'decline' }, { success: 'No aceptaron la propuesta (simulado).' })
          }
        >
          No aceptar
        </Button>
      </div>
    </Card>
  );
}
