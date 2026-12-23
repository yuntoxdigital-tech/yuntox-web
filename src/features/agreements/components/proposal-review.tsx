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
import { ProgressBar } from '@/shared/ui/progress-bar';
import { ROLE_LABELS } from '../domain/labels';
import { isReinforced } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { FeeBreakdown } from './fee-breakdown';
import { SafeguardList } from './safeguard-list';
import { ShareDialog } from './share-dialog';
import { UnavailableStep } from './unavailable-step';

export function ProposalReview({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const [isSharing, setIsSharing] = useState(false);
  const { folio, role, counterpartyName, quote, safeguards } = agreement;
  if (agreement.status !== 'draft') return <UnavailableStep folio={folio} />;

  return (
    <>
      <PageHeader title="Revisa tu propuesta" description="Comprueba las condiciones antes de compartirla." />
      <div className="mb-6">
        <ProgressBar label="Paso 3 de 3 · Revisión" value={3} max={3} />
      </div>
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
          <Card title="Costo del servicio" description="Se paga solo si ambas partes deciden formalizar.">
            <FeeBreakdown
              principalCents={quote.terms.principalCents}
              isReinforcedLevel={isReinforced(safeguards)}
            />
          </Card>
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
        isOpen={isSharing}
        onClose={() => setIsSharing(false)}
        onShared={() => router.push(ROUTES.agreement(folio))}
      />
    </>
  );
}
