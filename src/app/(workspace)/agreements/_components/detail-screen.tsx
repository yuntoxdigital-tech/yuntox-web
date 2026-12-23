'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { DetailWithReuse } from './detail-with-reuse';

export const DetailScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>{(agreement) => <DetailWithReuse agreement={agreement} />}</AgreementLoader>
);
