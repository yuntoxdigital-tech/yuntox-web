'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { DigidFormalization } from './digid-formalization';
import { ProfileRequired } from './profile-required';

export const DigidFormalizeScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => (
      <ProfileRequired agreement={agreement}>
        <DigidFormalization agreement={agreement} />
      </ProfileRequired>
    )}
  </AgreementLoader>
);
