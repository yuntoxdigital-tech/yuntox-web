'use client';

import type { ReactNode } from 'react';
import { SharerContext } from '@/features/agreements/components/sharer-context';
import { useAcceptConsents, useConsents } from '@/features/legal/data/consent-queries';
import { currentConsent } from '@/shared/domain/consent';
import { useProfile, useSaveProfile } from '@/features/profile/data/profile-queries';
import { EMPTY_PROFILE } from '@/features/profile/domain/profile';
import { notifyError } from '@/shared/ui/notify-error';
import { QueryState } from '@/shared/ui/query-state';
import { SharerForm, type Purpose, type SharerData } from './sharer-form';

/** Who shares or accepts needs an email and to be an adult. A complete profile already proves both. */
export function SharerProvider({ children, purpose = 'share' }: { children: ReactNode; purpose?: Purpose }) {
  const profile = useProfile();
  const consents = useConsents();
  const saveProfile = useSaveProfile();
  const accept = useAcceptConsents();

  const isAdult = Boolean(profile.data?.isComplete || currentConsent(consents.data ?? [], 'adult'));
  const { firstNames = '', paternalSurname = '' } = profile.data ?? {};
  const name = [firstNames, paternalSurname].filter(Boolean).join(' ');
  // Who shares signs the invitation: the other person reads the name before answering.
  const isNameAsked = purpose === 'share' && !firstNames;
  const isReady = Boolean(profile.data?.email) && isAdult && !isNameAsked;

  const save = async ({ email, ...names }: SharerData) => {
    try {
      await accept.mutateAsync(['adult']);
      await saveProfile.mutateAsync({
        ...EMPTY_PROFILE,
        isComplete: false,
        ...profile.data,
        ...names,
        email,
      });
    } catch (error) {
      notifyError(error);
    }
  };

  const form = (
    <QueryState query={profile}>
      {(saved) => (
        <SharerForm
          purpose={purpose}
          email={saved?.email ?? ''}
          isNameAsked={isNameAsked}
          isPending={accept.isPending || saveProfile.isPending}
          onSubmit={(data) => void save(data)}
        />
      )}
    </QueryState>
  );

  return <SharerContext value={{ isReady, name, form }}>{children}</SharerContext>;
}
