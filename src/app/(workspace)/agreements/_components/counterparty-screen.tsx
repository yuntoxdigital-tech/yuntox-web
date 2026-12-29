'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { CounterpartyPreview } from '@/features/agreements/components/counterparty-preview';
import { SharerProvider } from '../../../_sharer/sharer-provider';

export const CounterpartyScreen = ({ folio }: { folio: string }) => (
  <SharerProvider purpose="respond">
    <AgreementLoader folio={folio}>
      {(agreement) => <CounterpartyPreview agreement={agreement} />}
    </AgreementLoader>
  </SharerProvider>
);
