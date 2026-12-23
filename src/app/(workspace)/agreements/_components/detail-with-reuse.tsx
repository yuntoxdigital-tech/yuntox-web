'use client';

import { AgreementDetail } from '@/features/agreements/components/agreement-detail';
import type { Agreement } from '@/features/agreements/domain/types';
import { useStartAgreement } from '@/features/simulator/components/use-start-agreement';

export function DetailWithReuse({ agreement }: { agreement: Agreement }) {
  const startAgreement = useStartAgreement();
  const reuseTerms = () =>
    startAgreement(agreement.quote.terms, agreement.role === 'borrower' ? 'borrower' : 'lender');
  return <AgreementDetail agreement={agreement} onReuseTerms={reuseTerms} />;
}
