'use client';

import { ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { displayName } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { canFormalize, canOperate } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { DocumentDownloads } from './document-downloads';
import { RequirementsCard } from './requirements-card';
import { ServicePaymentCard } from './service-payment-card';
import { SignaturesCard, type SignatureStepProps } from './signatures-card';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

interface FormalizationProps {
  agreement: Agreement;
  /** Replaces the simulated signatures when a provider is connected. */
  SignatureStep?: ComponentType<SignatureStepProps>;
}

export function Formalization({ agreement, SignatureStep = SignaturesCard }: FormalizationProps) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const { folio, status, quote } = agreement;
  const isAvailable = status === 'accepted' && canOperate(agreement);
  // The page keeps its content while the confirmation navigates to the detail.
  if (!isAvailable && status !== 'formalized') return <UnavailableStep folio={folio} />;

  return (
    <>
      <PageHeader
        eyebrow={`Folio ${folio}`}
        title="Formaliza tu acuerdo"
        description={displayName(quote.terms)}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <RequirementsCard agreement={agreement} action={action} />
          <ServicePaymentCard agreement={agreement} action={action} />
          <SignatureStep agreement={agreement} action={action} />
        </div>
        <div className="space-y-6 lg:sticky lg:top-20">
          <Card title="Borradores">
            <DocumentDownloads agreement={agreement} />
          </Card>
          <Notice>
            Todo es una prueba: no constituye verificación, firma, cobro ni emisión con validez jurídica.
          </Notice>
          <Button
            variant="accent"
            icon={ShieldCheck}
            fullWidth
            disabled={!canFormalize(agreement)}
            isLoading={action.isRunning('formalize')}
            onClick={() =>
              action.run(
                { type: 'formalize' },
                { success: 'Acuerdo formalizado.', onDone: () => router.replace(ROUTES.agreement(folio)) },
              )
            }
          >
            Completar formalización
          </Button>
          <ButtonLink href={ROUTES.agreement(folio)} variant="ghost" fullWidth>
            Volver al acuerdo
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
