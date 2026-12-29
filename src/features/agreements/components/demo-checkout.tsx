'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { notifyError } from '@/shared/ui/notify-error';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { usePaymentView } from '../data/payment-queries';
import { demoPaymentRepository } from '../data/payment-repository';
import type { SimulatedOutcome } from '../data/demo-payment-repository';

/** Stands in for the page of Stripe in the demo. It asks for no card and charges nothing. */
export function DemoCheckout({ token }: { token: string }) {
  const router = useRouter();
  const query = usePaymentView(token, false);
  const [isSettling, setIsSettling] = useState(false);
  const back = ROUTES.pay(token);

  const settle = async (outcome: SimulatedOutcome) => {
    setIsSettling(true);
    try {
      await demoPaymentRepository.settle(token, outcome);
      router.replace(`${back}?estado=${outcome === 'failed' ? 'rechazado' : 'exito'}`);
    } catch (error) {
      setIsSettling(false);
      notifyError(error, { 'not-payable': 'Este pago ya no está disponible.' });
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader eyebrow="Simulación" title="Página de pago de prueba" />
      <div className="space-y-4">
        <Notice tone="warning" title="Esto no es Stripe">
          Es una pantalla de demostración: no pide datos de tarjeta y no cobra nada.
        </Notice>
        <QueryState query={query}>
          {({ state, fee }) =>
            (state === 'pending' || state === 'processing') && fee ? (
              <Card title={`Total: ${formatMoney(fee.totalCents)} MXN`}>
                <div className="space-y-3">
                  <Button fullWidth disabled={isSettling} onClick={() => void settle('paid')}>
                    Simular pago aprobado
                  </Button>
                  {state === 'pending' ? (
                    <Button
                      variant="secondary"
                      fullWidth
                      disabled={isSettling}
                      onClick={() => void settle('processing')}
                    >
                      Simular pago en proceso
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    fullWidth
                    disabled={isSettling}
                    onClick={() =>
                      // What was in process has to be told that it failed.
                      state === 'processing'
                        ? void settle('failed')
                        : router.replace(`${back}?estado=rechazado`)
                    }
                  >
                    Simular pago rechazado
                  </Button>
                  <ButtonLink href={back} variant="ghost" fullWidth>
                    Volver sin pagar
                  </ButtonLink>
                </div>
              </Card>
            ) : (
              <ButtonLink href={back} fullWidth>
                Volver a la página de pago
              </ButtonLink>
            )
          }
        </QueryState>
      </div>
    </div>
  );
}
