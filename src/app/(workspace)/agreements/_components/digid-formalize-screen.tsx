'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { Formalization } from '@/features/agreements/components/formalization';
import { DigidSignatures } from './digid-signatures';
import { ProfileRequired } from './profile-required';

export const DigidFormalizeScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => (
      <ProfileRequired agreement={agreement}>
        <Formalization agreement={agreement} SignatureStep={DigidSignatures} />
      </ProfileRequired>
    )}
  </AgreementLoader>
);
