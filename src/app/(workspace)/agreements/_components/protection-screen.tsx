'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { SafeguardPicker } from '@/features/agreements/components/safeguard-picker';

export const ProtectionScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>{(agreement) => <SafeguardPicker agreement={agreement} />}</AgreementLoader>
);
