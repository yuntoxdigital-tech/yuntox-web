'use client';

import { Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { displayName } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { KeyValues } from '@/shared/ui/key-values';
import { LoanConditions } from '@/shared/ui/loan-conditions';
import { LoanTotal } from '@/shared/ui/loan-total';
import { PageHeader } from '@/shared/ui/page-header';
import { ROLE_LABELS } from '../domain/labels';
import type { Agreement } from '../domain/types';
import { SafeguardList } from './safeguard-list';
import { ServiceCostCard } from './service-cost-card';
import { ShareDialog } from './share-dialog';
import { StepProgress } from './step-progress';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

export function ProposalReview({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const [isSharing, setIsSharing] = useState(false);
  const { folio, role, counterpartyName, quote, safeguards } = agreement;
  if (agreement.status !== 'draft' && !action.isBusy) return <UnavailableStep folio={folio} />;

  return (
    <>
      <PageHeader title="Revisa tu propuesta" description="Comprueba las condiciones antes de compartirla." />
      <StepProgress step="Revisión" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <LoanTotal quote={quote} />
          <Card title={displayName(quote.terms)}>
            <KeyValues
              items={[
                ['Folio', folio],
                ['Tu participación', ROLE_LABELS[role]],
                ['Contraparte', counterpartyName],
              ]}
            />
            <LoanConditions quote={quote} />
          </Card>
          <Card title="Calendario de pagos">
            <InstallmentTable quote={quote} />
          </Card>
        </div>
        <div className="space-y-6 lg:sticky lg:top-20">
          <Card title={role === 'borrower' ? 'Respaldos ofrecidos' : 'Respaldos solicitados'}>
            <SafeguardList safeguards={safeguards} />
          </Card>
          <ServiceCostCard principalCents={quote.terms.principalCents} safeguards={safeguards} />
          <div className="space-y-3">
            <Button variant="accent" icon={Send} fullWidth onClick={() => setIsSharing(true)}>
              Compartir propuesta
            </Button>
            <ButtonLink href={ROUTES.protection(folio)} variant="secondary" fullWidth>
              Cambiar respaldos
            </ButtonLink>
            <ButtonLink href={ROUTES.edit(folio)} variant="ghost" fullWidth>
              Modificar condiciones
            </ButtonLink>
          </div>
        </div>
      </div>
      <ShareDialog
        agreement={agreement}
        action={action}
        isOpen={isSharing}
        onClose={() => setIsSharing(false)}
        onShared={() => router.push(ROUTES.agreement(folio))}
      />
    </>
  );
}
