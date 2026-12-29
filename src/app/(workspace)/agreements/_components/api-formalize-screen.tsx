'use client';

import { AgreementLoader } from '@/features/agreements/components/agreement-loader';
import { Formalization } from '@/features/agreements/components/formalization';
import { SigningStatusCard } from '@/features/agreements/components/signing-status-card';
import { ProfileRequired } from './profile-required';

/** With the API the signing is only followed here: nothing is signed or completed from the browser. */
export const ApiFormalizeScreen = ({ folio }: { folio: string }) => (
  <AgreementLoader folio={folio}>
    {(agreement) => (
      <ProfileRequired agreement={agreement}>
        <Formalization agreement={agreement} SignatureStep={SigningStatusCard} />
      </ProfileRequired>
    )}
  </AgreementLoader>
);
