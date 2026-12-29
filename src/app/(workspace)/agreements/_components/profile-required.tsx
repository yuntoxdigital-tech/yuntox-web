'use client';

import type { ReactNode } from 'react';
import { isFeeSettled } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { useProfile } from '@/features/profile/data/profile-queries';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { QueryState } from '@/shared/ui/query-state';
import { useIdentityConsent } from '../../_components/use-identity-consent';

/**
 * Formal documents need the data of who creates them, asked after the payment. In production
 * the API must check it too.
 */
export function ProfileRequired({ agreement, children }: { agreement: Agreement; children: ReactNode }) {
  // Identity data also go to the signature provider, so their consent is needed here too.
  const { grantedOn } = useIdentityConsent();
  const profileQuery = useProfile();
  if (!isFeeSettled(agreement)) return children;
  return (
    <QueryState query={profileQuery}>
      {(profile) =>
        profile?.isComplete && grantedOn ? (
          children
        ) : (
          <EmptyState
            isPage
            title={
              profile?.isComplete
                ? 'Autoriza el uso de tus datos de identidad'
                : 'Completa tu perfil para formalizar'
            }
            description="Tus datos aparecen en el contrato y el pagaré. Tu acuerdo te espera: no se pierde nada."
            action={<ButtonLink href={ROUTES.profile}>Completar mi perfil</ButtonLink>}
          />
        )
      }
    </QueryState>
  );
}
