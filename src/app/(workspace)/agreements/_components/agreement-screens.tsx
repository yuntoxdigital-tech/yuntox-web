'use client';

import type { ComponentType } from 'react';
import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { CounterpartyPreview } from '@/features/agreements/components/counterparty-preview';
import { Formalization } from '@/features/agreements/components/formalization';
import { ProposalReview } from '@/features/agreements/components/proposal-review';
import { SafeguardPicker } from '@/features/agreements/components/safeguard-picker';
import type { Agreement } from '@/features/agreements/domain/types';
import { DetailWithReuse } from './detail-with-reuse';
import { DigidFormalization } from './digid-formalization';
import { EditAgreement } from './edit-agreement';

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
export const DigidFormalizeScreen = withAgreement(DigidFormalization);
export const CounterpartyScreen = withAgreement(CounterpartyPreview);
