'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { CounterpartyPreview } from '@/features/agreements/components/counterparty-preview';

export const CounterpartyScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => <CounterpartyPreview agreement={agreement} />}
  </AgreementLoader>
);
