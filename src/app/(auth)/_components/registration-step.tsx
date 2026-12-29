'use client';

import { RegistrationCode } from '@/features/auth/components/registration-code';
import { consentRepository } from '@/features/legal/data/consent-repository';

/** The documents accepted in the first step are recorded for the account that was just created. */
export const RegistrationStep = ({ destination }: { destination: string }) => (
  <RegistrationCode
    destination={destination}
    onRegistered={() => consentRepository.accept(['terms', 'privacy'])}
  />
);
