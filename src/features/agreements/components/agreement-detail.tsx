'use client';

import { IS_DEMO } from '@/shared/config/env';
import { displayName, type Installment } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanConditions, LoanTotal } from '@/shared/ui/loan-summary';
import { PageHeader } from '@/shared/ui/page-header';
import { ROLE_LABELS } from '../domain/labels';
import { canOperate, isClosed, isNextInstallmentOverdue, isOperational } from '../domain/rules';
import { isReinforced, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { AgreementHistory } from './agreement-history';
import { DemoResponseCard } from './demo-response-card';
import { DocumentDownloads } from './document-downloads';
import { FeeBreakdown } from './fee-breakdown';
import { NextStepCard } from './next-step-card';
import { PaymentTracker } from './payment-tracker';
import { SafeguardList } from './safeguard-list';
import { StatusBadge } from './status-badge';

function InstallmentStatus({ agreement, number }: { agreement: Agreement; number: Installment['number'] }) {
  const { paidInstallments } = agreement.progress;
  if (number <= paidInstallments) return <Badge tone="success">Pagada</Badge>;
  if (number === paidInstallments + 1 && isNextInstallmentOverdue(agreement, businessDate()))
    return <Badge tone="danger">Vencida</Badge>;
  return <Badge>Pendiente</Badge>;
}

function SafeguardStatus({ agreement, id }: { agreement: Agreement; id: SafeguardId }) {
  const { verifiedEvidence, submittedEvidence, guarantor } = agreement.progress;
  const isDone =
    verifiedEvidence.includes(id) ||
    (id === 'guarantor' && guarantor === 'confirmed') ||
    ((id === 'loanContract' || id === 'promissoryNote') && isOperational(agreement));
  if (isDone) return <Badge tone="success">Listo</Badge>;
  return <Badge>{submittedEvidence.includes(id) ? 'En revisión' : 'Pendiente'}</Badge>;
}

interface AgreementDetailProps {
  agreement: Agreement;
  onReuseTerms: () => void;
}

export function AgreementDetail({ agreement, onReuseTerms }: AgreementDetailProps) {
  const { folio, version, role, status, counterpartyName, quote, safeguards, isExample } = agreement;
  const hasPayments = isOperational(agreement);
  return (
    <>
      <PageHeader
        eyebrow={`Folio ${folio} · Versión ${version}${isExample ? ' · Ejemplo ficticio' : ''}`}
        title={displayName(quote.terms)}
        description={
          <>
            Tu participación: {ROLE_LABELS[role]} · Contraparte: {counterpartyName} · Préstamo de{' '}
            {formatMoney(quote.terms.principalCents)} MXN
          </>
        }
        action={<StatusBadge status={status} />}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6 lg:sticky lg:top-20 lg:order-last">
          <NextStepCard agreement={agreement} onReuseTerms={onReuseTerms} />
          {IS_DEMO && status === 'sent' && canOperate(agreement) ? (
            <DemoResponseCard agreement={agreement} />
          ) : null}
        </div>
        <div className="min-w-0 space-y-6">
          {hasPayments ? <PaymentTracker agreement={agreement} /> : null}
          <LoanTotal quote={quote} />
          <Card title="Condiciones">
            <LoanConditions quote={quote} />
          </Card>
          <Card title="Calendario de pagos">
            <InstallmentTable
              quote={quote}
              {...(hasPayments
                ? {
                    renderStatus: ({ number }: Installment) => (
                      <InstallmentStatus agreement={agreement} number={number} />
                    ),
                  }
                : {})}
            />
          </Card>
          <Card title="Respaldos">
            <SafeguardList
              safeguards={safeguards}
              renderStatus={(id) => <SafeguardStatus agreement={agreement} id={id} />}
            />
          </Card>
          {hasPayments || isClosed(agreement) ? null : (
            <Card title="Costo del servicio" description="Se paga solo si ambas partes deciden formalizar.">
              <FeeBreakdown
                principalCents={quote.terms.principalCents}
                isReinforcedLevel={isReinforced(safeguards)}
              />
            </Card>
          )}
          {hasPayments ? (
            <Card title="Documentos" description="Vistas previas sin validez jurídica.">
              <DocumentDownloads agreement={agreement} />
            </Card>
          ) : null}
          <AgreementHistory agreement={agreement} />
        </div>
      </div>
    </>
  );
}
