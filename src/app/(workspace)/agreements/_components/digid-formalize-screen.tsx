'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { DigidFormalization } from './digid-formalization';

export const DigidFormalizeScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => <DigidFormalization agreement={agreement} />}
  </AgreementLoader>
);
