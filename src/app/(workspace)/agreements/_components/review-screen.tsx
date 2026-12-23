'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { ProposalReview } from '@/features/agreements/components/proposal-review';

export const ReviewScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>{(agreement) => <ProposalReview agreement={agreement} />}</AgreementLoader>
);
