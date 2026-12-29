'use client';

import { Badge } from '@/shared/ui/badge';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useProfile } from '../data/profile-queries';
import { ProfileForm, type IdentityConsent } from './profile-form';

export function ProfileEditor({ phone, identity }: { phone: string; identity: IdentityConsent }) {
  const query = useProfile();
  return (
    <>
      <PageHeader
        title="Mi perfil"
        description="Tus datos identifican los acuerdos que formalizas."
        action={
          query.isSuccess ? (
            <Badge tone={query.data?.isComplete ? 'success' : 'accent'}>
              {query.data?.isComplete ? 'Completo' : 'Pendiente'}
            </Badge>
          ) : null
        }
      />
      <QueryState query={query}>
        {(profile) => <ProfileForm phone={phone} profile={profile} identity={identity} />}
      </QueryState>
    </>
  );
}
