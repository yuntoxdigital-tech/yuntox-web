'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { Formalization } from '@/features/agreements/components/formalization';

export const FormalizeScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>{(agreement) => <Formalization agreement={agreement} />}</AgreementLoader>
);
