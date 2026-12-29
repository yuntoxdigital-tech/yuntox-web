'use client';

import { useQueryClient } from '@tanstack/react-query';
import { forgetMyDocuments } from '@/features/agreements/data/forget-documents';
import { AGREEMENTS_KEY } from '@/features/agreements/data/store-agreement';
import { useAcceptConsents, useConsents, useRevokeConsent } from '@/features/legal/data/consent-queries';
import { currentConsent } from '@/shared/domain/consent';
import { PROFILE_KEY } from '@/features/profile/data/profile-queries';
import { businessDate, formatDate } from '@/shared/lib/dates';

/** The express consent for identity data, for the screens that ask for them or send them out. */
export function useIdentityConsent() {
  const query = useConsents();
  const accept = useAcceptConsents();
  const revoke = useRevokeConsent();
  const queryClient = useQueryClient();
  const record = currentConsent(query.data ?? [], 'identity');
  return {
    grantedOn: record
      ? `Autorizaste el uso de tus datos de identidad el ${formatDate(businessDate(new Date(record.acceptedAt)))} (versión ${record.version}).`
      : null,
    grant: () => accept.mutateAsync(['identity']),
    revoke: async () => {
      // What shows who the person is goes first: if something fails, the consent stays and so does the way
      // to try again.
      try {
        await forgetMyDocuments();
      } finally {
        await queryClient.invalidateQueries({ queryKey: AGREEMENTS_KEY });
      }
      await revoke.mutateAsync('identity');
      // The API deletes the identity data on its side: what was read before may not exist anymore.
      await queryClient.resetQueries({ queryKey: PROFILE_KEY });
    },
  };
}
