'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { Checkbox } from '@/shared/ui/checkbox';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanConditions } from '@/shared/ui/loan-conditions';
import { LoanTotal } from '@/shared/ui/loan-total';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { isReinforced } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { FeeBreakdown } from './fee-breakdown';
import { SafeguardList } from './safeguard-list';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

type Account = 'existing' | 'new';
type Response = 'accept' | 'requestAdjustments' | 'decline';

const ACCOUNTS: Record<Account, string> = { existing: 'Ya tiene cuenta', new: 'Es una persona nueva' };
const ACCOUNT_RESULTS: Record<Account, string> = {
  existing: 'Se simula que inició sesión con su cuenta.',
  new: 'Se simulan registro, código y perfil completos.',
};

/** Demo of what the invited person will see. The public page will live at /i/[token]. */
export function CounterpartyPreview({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const [account, setAccount] = useState<Account>('existing');
  const [hasReviewed, setHasReviewed] = useState(false);
  const { folio, version, role, status, counterpartyName, quote, safeguards } = agreement;
  if (status !== 'sent') return <UnavailableStep folio={folio} />;

  const respond = (type: Response) =>
    action.run(
      { type },
      { success: 'Respuesta registrada.', onDone: () => router.replace(ROUTES.agreement(folio)) },
    );

  return (
    <>
      <PageHeader
        eyebrow="Vista de la contraparte · simulación"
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
          <Card title="Costo del servicio" description="Se paga solo si ambas partes deciden formalizar.">
            <FeeBreakdown
              principalCents={quote.terms.principalCents}
              isReinforcedLevel={isReinforced(safeguards)}
            />
          </Card>
          <Card title="Responder">
            <div className="space-y-4">
              <ChoiceGroup
                legend="Situación de la persona"
                name="account"
                options={ACCOUNTS}
                selected={account}
                onChange={(event) => setAccount(event.target.value as Account)}
              />
              <Notice>{ACCOUNT_RESULTS[account]}</Notice>
              <Checkbox
                label={`Revisé las condiciones de la versión ${version}.`}
                checked={hasReviewed}
                onChange={(event) => setHasReviewed(event.target.checked)}
              />
              <Button fullWidth disabled={!hasReviewed || action.isPending} onClick={() => respond('accept')}>
                Aceptar propuesta
              </Button>
              <Button
                variant="secondary"
                fullWidth
                disabled={action.isPending}
                onClick={() => respond('requestAdjustments')}
              >
                Solicitar ajustes
              </Button>
              <Button
                variant="ghost"
                fullWidth
                disabled={action.isPending}
                onClick={() => respond('decline')}
              >
                No aceptar
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
