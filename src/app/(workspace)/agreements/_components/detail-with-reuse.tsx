'use client';

import { AgreementDetail } from '@/features/agreements/components/agreement-detail';
import { toCreatorRole } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { useStartAgreement } from '@/features/simulator/components/use-start-agreement';

export function DetailWithReuse({ agreement }: { agreement: Agreement }) {
  const startAgreement = useStartAgreement();
  const reuseTerms = () => startAgreement(agreement.quote.terms, toCreatorRole(agreement.role));
  return <AgreementDetail agreement={agreement} onReuseTerms={reuseTerms} />;
}
