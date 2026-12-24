'use client';

import type { ReactNode } from 'react';
import { useProfile } from '@/features/profile/data/profile-queries';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { QueryState } from '@/shared/ui/query-state';

/** Formal documents need the data of who creates them. In production the API must check it too. */
export const ProfileRequired = ({ children }: { children: ReactNode }) => (
  <QueryState query={useProfile()}>
    {(profile) =>
      profile?.isComplete ? (
        children
      ) : (
        <EmptyState
          isPage
          title="Completa tu perfil para formalizar"
          description="Tus datos aparecen en el contrato y el pagaré. Tu acuerdo te espera: no se pierde nada."
          action={<ButtonLink href={ROUTES.profile}>Completar mi perfil</ButtonLink>}
        />
      )
    }
  </QueryState>
);
