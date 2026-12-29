'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { ResultWithActions } from './result-with-actions';

export const ResultScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => <ResultWithActions agreement={agreement} />}
  </AgreementLoader>
);
