'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { DocumentsStep } from './documents-step';

export const DocumentsScreen = ({ folio, phone }: { folio: string; phone: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => <DocumentsStep agreement={agreement} phone={phone} />}
  </AgreementLoader>
);
