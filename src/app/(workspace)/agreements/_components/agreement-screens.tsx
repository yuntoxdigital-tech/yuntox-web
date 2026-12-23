'use client';

import { useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import { AgreementDetail } from '@/features/agreements/components/agreement-detail';
import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { CounterpartyPreview } from '@/features/agreements/components/counterparty-preview';
import { Formalization } from '@/features/agreements/components/formalization';
import { ProposalReview } from '@/features/agreements/components/proposal-review';
import { SafeguardPicker } from '@/features/agreements/components/safeguard-picker';
import type { Agreement } from '@/features/agreements/domain/types';
import { saveLoanDraft } from '@/features/simulator/data/loan-draft';
import { ROUTES } from '@/shared/config/routes';
import { EditAgreement } from './edit-agreement';

function DetailWithReuse({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const reuseTerms = () => {
    saveLoanDraft(agreement.quote.terms);
    const role = agreement.role === 'borrower' ? 'borrower' : 'lender';
    router.push(ROUTES.newAgreement({ role, source: 'simulation' }));
  };
  return <AgreementDetail agreement={agreement} onReuseTerms={reuseTerms} />;
}

/** Gives a screen its agreement, with loading, missing and error states already solved. */
const withAgreement = (Screen: ComponentType<{ agreement: Agreement }>) =>
  function AgreementScreen({ folio }: { folio: string }) {
    return <AgreementLoader folio={folio}>{(agreement) => <Screen agreement={agreement} />}</AgreementLoader>;
  };

export const DetailScreen = withAgreement(DetailWithReuse);
export const ProtectionScreen = withAgreement(SafeguardPicker);
export const ReviewScreen = withAgreement(ProposalReview);
export const EditScreen = withAgreement(EditAgreement);
export const FormalizeScreen = withAgreement(Formalization);
export const CounterpartyScreen = withAgreement(CounterpartyPreview);
