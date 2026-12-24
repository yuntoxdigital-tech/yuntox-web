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
      title="Respuesta de la contraparte"
      description="Muéstrale la propuesta y registra aquí lo que decida."
    >
      <div className="space-y-3">
        <ButtonLink href={ROUTES.counterparty(agreement.folio)} variant="secondary" fullWidth>
          Abrir vista de la contraparte
        </ButtonLink>
        <Button
          variant="ghost"
          fullWidth
          isLoading={action.isRunning('accept')}
          onClick={() => action.run({ type: 'accept' }, { success: 'La contraparte aceptó.' })}
        >
          Aceptar propuesta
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
          No aceptar
        </Button>
      </div>
    </Card>
  );
}
