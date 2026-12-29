'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { Formalization } from '@/features/agreements/components/formalization';
import { ProfileRequired } from './profile-required';

export const FormalizeScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => (
      <ProfileRequired agreement={agreement}>
        <Formalization agreement={agreement} />
      </ProfileRequired>
    )}
  </AgreementLoader>
);
