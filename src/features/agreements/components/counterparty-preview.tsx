'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanConditions } from '@/shared/ui/loan-conditions';
import { LoanTotal } from '@/shared/ui/loan-total';
import { PageHeader } from '@/shared/ui/page-header';
import type { Agreement } from '../domain/types';
import { SafeguardList } from './safeguard-list';
import { ServiceCostCard } from './service-cost-card';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

type Response = 'accept' | 'requestAdjustments' | 'decline';

/** What the invited person sees. The public page will live at /i/[token]. */
export function CounterpartyPreview({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const [hasReviewed, setHasReviewed] = useState(false);
  const { folio, version, role, status, counterpartyName, quote, safeguards } = agreement;
  if (status !== 'sent' && !action.isBusy) return <UnavailableStep folio={folio} />;

  const respond = (type: Response) =>
    action.run(
      { type },
      { success: 'Respuesta registrada.', onDone: () => router.replace(ROUTES.agreement(folio)) },
    );

  return (
    <>
      <PageHeader
        eyebrow="Vista de la contraparte"
        title={`Hola, ${counterpartyName}. ${role === 'lender' ? 'Te ofrecen' : 'Te solicitan'} un préstamo`}
        description={`${formatMoney(quote.terms.principalCents)} MXN · Folio ${folio} · Versión ${version}`}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <LoanTotal quote={quote} />
          <Card title="Condiciones de la propuesta">
            <LoanConditions quote={quote} />
          </Card>
          <Card title="Calendario de pagos">
            <InstallmentTable quote={quote} />
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Respaldos">
            <SafeguardList safeguards={safeguards} />
          </Card>
          <ServiceCostCard principalCents={quote.terms.principalCents} safeguards={safeguards} />
          <Card title="Responder">
            <div className="space-y-4">
              <Checkbox
                label={`Revisé las condiciones de la versión ${version}.`}
                checked={hasReviewed}
                onChange={(event) => setHasReviewed(event.target.checked)}
              />
              <Button fullWidth disabled={!hasReviewed || action.isBusy} onClick={() => respond('accept')}>
                Aceptar propuesta
              </Button>
              <Button
                variant="secondary"
                fullWidth
                disabled={action.isBusy}
                onClick={() => respond('requestAdjustments')}
              >
                Solicitar ajustes
              </Button>
              <Button variant="ghost" fullWidth disabled={action.isBusy} onClick={() => respond('decline')}>
                No aceptar
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
