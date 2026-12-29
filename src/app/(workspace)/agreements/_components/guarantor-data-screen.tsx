'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { GuarantorDataStep } from './guarantor-data-step';

export const GuarantorDataScreen = ({ folio, phone }: { folio: string; phone: string }) => (
  <BrowserOnly>
    <AgreementLoader folio={folio}>
      {(agreement) => <GuarantorDataStep agreement={agreement} phone={phone} />}
    </AgreementLoader>
  </BrowserOnly>
);
