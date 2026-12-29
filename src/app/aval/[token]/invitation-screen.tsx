'use client';

import { GuarantorVerification } from '@/features/agreements/components/guarantor-verification';
import { useInvitation } from '@/features/agreements/data/guarantor-invitation-queries';
import { EmptyState } from '@/shared/ui/empty-state';
import { QueryState } from '@/shared/ui/query-state';
import { VerifiedInvitation } from './verified-invitation';

const ENDED = {
  invalid: ['Esta liga no funciona', 'Revisa que la hayas abierto completa o pide una nueva invitación.'],
  expired: ['La invitación venció', 'Pide a quien te invitó que la envíe de nuevo.'],
  closed: [
    'La invitación ya no está activa',
    'Si respondiste, tu respuesta quedó registrada. No tienes que hacer nada.',
  ],
} as const;

export function InvitationScreen({ token, account }: { token: string; account: string | null }) {
  const invitation = useInvitation(token);
  return (
    <QueryState query={invitation}>
      {({ state, phoneEnding = '', isVerified }) => {
        if (state !== 'open')
          return <EmptyState isPage title={ENDED[state][0]} description={ENDED[state][1]} />;
        return isVerified ? (
          <VerifiedInvitation token={token} account={account} />
        ) : (
          <GuarantorVerification token={token} phoneEnding={phoneEnding} />
        );
      }}
    </QueryState>
  );
}
