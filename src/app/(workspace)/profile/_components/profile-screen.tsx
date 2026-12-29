'use client';

import { ProfileEditor } from '@/features/profile/components/profile-editor';
import { ROUTES } from '@/shared/config/routes';
import { Card } from '@/shared/ui/card';
import { TextLink } from '@/shared/ui/text-link';
import { useIdentityConsent } from '../../_components/use-identity-consent';

export function ProfileScreen({ phone }: { phone: string }) {
  return (
    <div className="space-y-6">
      <div>
        <ProfileEditor phone={phone} identity={useIdentityConsent()} />
      </div>
      <Card title="Tus datos y tu cuenta" description="Cómo pedir la baja y ejercer tus derechos.">
        <p className="flex flex-wrap gap-x-6">
          <TextLink href={ROUTES.privacy}>Aviso de privacidad</TextLink>
          <TextLink href={ROUTES.terms}>Términos y condiciones</TextLink>
        </p>
      </Card>
    </div>
  );
}
