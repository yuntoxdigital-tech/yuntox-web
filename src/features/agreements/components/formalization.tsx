'use client';

import { ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { businessDate } from '@/shared/lib/dates';
import { displayName } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { formalizationStep } from '../domain/formalization-step';
import { canFormalize, canOperate, currentStatus } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { DocumentDownloads } from './document-downloads';
import { GuarantorCard } from './guarantor-card';
import { RequirementsCard } from './requirements-card';
import { PaymentCard } from './payment-card';
import { SignaturesCard, type SignatureStepProps } from './signatures-card';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

interface FormalizationProps {
  agreement: Agreement;
  /** Where people sign, when a provider is connected. */
  SignatureStep?: ComponentType<SignatureStepProps>;
}

export function Formalization({ agreement, SignatureStep = SignaturesCard }: FormalizationProps) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const { folio, quote } = agreement;
  const isParty = canOperate(agreement);
  const isAvailable = currentStatus(agreement, businessDate()) === 'accepted';
  const step = formalizationStep(agreement, businessDate());
  // The page keeps its content while the confirmation just made here navigates to the detail.
  if (!isAvailable && !action.isBusy) return <UnavailableStep folio={folio} />;

  return (
    <>
      <PageHeader
        eyebrow={`Folio ${folio}`}
        title={isParty ? 'Formaliza tu acuerdo' : 'Firma de contrato y pagaré'}
        description={displayName(quote.terms)}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {/* Without a guarantor to wait for, replacing it is what comes first. */}
          {step === 'guarantor' ? <GuarantorCard agreement={agreement} /> : null}
          {/* The documents and the payment are of the parties. */}
          {isParty ? (
            <>
              <RequirementsCard
                agreement={agreement}
                title="1. Documentación y respaldos"
                isSecondary={step !== 'documents'}
              />
              <PaymentCard
                agreement={agreement}
                title="2. Pago del servicio"
                isSecondary={step !== 'payment'}
              />
            </>
          ) : null}
          {step === 'guarantor' ? null : <GuarantorCard agreement={agreement} />}
          <SignatureStep agreement={agreement} action={action} />
        </div>
        <div className="space-y-6 lg:sticky lg:top-20">
          {isParty ? (
            <Card title="Borradores">
              <DocumentDownloads agreement={agreement} />
            </Card>
          ) : null}
          {IS_DEMO ? (
            <Notice>
              Versión de demostración: no constituye verificación, firma, cobro ni emisión con validez
              jurídica.
            </Notice>
          ) : null}
          {/* Outside the demo the API completes it when the providers confirm. */}
          {IS_DEMO && canFormalize(agreement) ? (
            <Button
              icon={ShieldCheck}
              fullWidth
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
          ) : null}
          <ButtonLink href={ROUTES.agreement(folio)} variant="ghost" fullWidth>
            Volver al acuerdo
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
