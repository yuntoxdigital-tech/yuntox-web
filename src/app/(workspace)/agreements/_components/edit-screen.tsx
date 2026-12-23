'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { EditAgreement } from './edit-agreement';

export const EditScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>{(agreement) => <EditAgreement agreement={agreement} />}</AgreementLoader>
);
