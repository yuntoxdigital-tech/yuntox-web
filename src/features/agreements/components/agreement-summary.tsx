import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanTotal, type TotalView } from '@/shared/ui/loan-total';
import { nounOf } from '../domain/noun';
import type { Agreement } from '../domain/types';
import { AgreementHeadline } from './agreement-headline';
import { FinancialConditions } from './financial-conditions';
import { LegalNotices } from './legal-notices';
import { ProtectionMeter } from './protection-meter';
import { SafeguardList } from './safeguard-list';
import { ServiceCostCard } from './service-cost-card';
import { SupportDetails } from './support-details';

interface AgreementSummaryProps {
  agreement: Agreement;
  totalView?: TotalView;
  /** Shown above the summary of the second column. */
  aside?: ReactNode;
  actions: ReactNode;
  /** Who was invited never sees what the service costs. */
  hidesCost?: boolean;
}

/** The third step of who starts the agreement, and what who was invited reads before answering. */
export function AgreementSummary({
  agreement,
  totalView = 'total',
  aside,
  actions,
  hidesCost = false,
}: AgreementSummaryProps) {
  const { quote, safeguards } = agreement;
  const isRequest = nounOf(agreement) === 'solicitud';
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-6">
        {aside}
        <AgreementHeadline agreement={agreement} amountLabel="Monto acordado" />
        <LoanTotal quote={quote} view={totalView} />
        <FinancialConditions quote={quote} safeguards={safeguards} />
        <Card title="Calendario de pagos">
          <InstallmentTable quote={quote} isCollapsible />
        </Card>
      </div>
      <div className="min-w-0 space-y-6">
        <Card title={`Respaldos y documentos ${isRequest ? 'ofrecidos' : 'solicitados'}`}>
          <div className="space-y-4">
            <SafeguardList safeguards={safeguards} />
            <ProtectionMeter safeguards={safeguards} />
          </div>
        </Card>
        <SupportDetails {...agreement} />
        <LegalNotices safeguards={safeguards} />
        {hidesCost ? null : (
          <ServiceCostCard principalCents={quote.terms.principalCents} safeguards={safeguards} />
        )}
        <div className="space-y-3">{actions}</div>
      </div>
    </div>
  );
}
