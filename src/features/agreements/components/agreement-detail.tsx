'use client';

import type { ReactNode } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { type Installment } from '@/shared/domain/loan';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanTotal } from '@/shared/ui/loan-total';
import { PageHeader } from '@/shared/ui/page-header';
import { businessDate } from '@/shared/lib/dates';
import { ROLE_LABELS } from '../domain/labels';
import { counterpartName, isOperational, isOwner, isSimulatedCounterparty } from '../domain/rules';
import { viewOf } from '../domain/stage';
import type { Agreement } from '../domain/types';
import { AgreementHistory } from './agreement-history';
import { SupportDetails } from './support-details';
import { DemoResponseCard } from './demo-response-card';
import { DocumentsCard } from './documents-card';
import type { NewProposalProps } from './new-proposal-actions';
import { NextStepCard } from './next-step-card';
import { AgreementRequirements } from './agreement-requirements';
import { ResponderNotice } from './responder-notice';
import { PaymentTracker } from './payment-tracker';
import { ServiceCard } from './service-card';
import { SignedDocumentsCard } from './signed-documents-card';
import { AgreementHeadline } from './agreement-headline';
import { FinancialConditions } from './financial-conditions';
import { GuarantorCard } from './guarantor-card';
import { GuarantorBack } from './guarantor-back';
import { InstallmentStatus } from './installment-status';

/** Longer schedules are added in batches, so the page does not draw hundreds of rows at once. */
const COLLAPSIBLE_ROWS = 60;

interface AgreementDetailProps extends NewProposalProps {
  agreement: Agreement;
  /** Replaces the card of the signed document when a signing provider has more to offer. */
  signedDocuments?: ReactNode;
}

const describeParticipation = (agreement: Agreement): string =>
  agreement.role === 'guarantor'
    ? `Participas como aval · Prestamista: ${agreement.lenderName ?? 'quien presta'} · Prestatario: ${counterpartName(agreement)}`
    : `Tu participación: ${ROLE_LABELS[agreement.role]} · Contraparte: ${counterpartName(agreement)}`;

export function AgreementDetail({ agreement, signedDocuments, ...proposal }: AgreementDetailProps) {
  const { folio, version, role, status, quote, safeguards, isExample } = agreement;
  const hasPayments = isOperational(agreement);
  // The card of the next step has the main button, so the others give way. Outside the demo some of its
  // actions are not offered yet.
  const nextAction = viewOf(agreement, businessDate()).action;
  const isSecondary = nextAction !== null && (IS_DEMO || nextAction !== 'share');
  return (
    <>
      <PageHeader
        eyebrow={`Folio ${folio} · Versión ${version}${isExample ? ' · Ejemplo ficticio' : ''}`}
        title="Detalle del acuerdo"
        description={describeParticipation(agreement)}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6 lg:sticky lg:top-20 lg:order-last">
          <NextStepCard agreement={agreement} {...proposal} />
          {status === 'sent' && isOwner(agreement) && isSimulatedCounterparty(agreement) ? (
            <DemoResponseCard agreement={agreement} />
          ) : null}
        </div>
        <div className="min-w-0 space-y-6">
          <ResponderNotice agreement={agreement} />
          <AgreementHeadline agreement={agreement} amountLabel="Monto prestado" />
          {hasPayments ? <PaymentTracker agreement={agreement} /> : null}
          {/* What the parties deliver is not for the guarantor. */}
          {role === 'guarantor' ? null : (
            <AgreementRequirements agreement={agreement} isSecondary={isSecondary} />
          )}
          <GuarantorCard agreement={agreement} />
          <LoanTotal quote={quote} />
          <FinancialConditions quote={quote} safeguards={safeguards} />
          <Card title="Calendario de pagos">
            <InstallmentTable
              quote={quote}
              isCollapsible={quote.installments.length <= COLLAPSIBLE_ROWS}
              isFull={role === 'guarantor'}
              {...(hasPayments
                ? {
                    renderStatus: (installment: Installment) => (
                      <InstallmentStatus agreement={agreement} installment={installment} />
                    ),
                  }
                : {})}
            />
          </Card>
          <SupportDetails {...agreement} />
          <ServiceCard agreement={agreement} isSecondary={isSecondary} />
          {signedDocuments ?? <SignedDocumentsCard agreement={agreement} />}
          <DocumentsCard agreement={agreement} />
          <AgreementHistory agreement={agreement} />
          <GuarantorBack role={role} />
        </div>
      </div>
    </>
  );
}
