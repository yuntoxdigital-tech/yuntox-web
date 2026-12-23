import type { Metadata } from 'next';
import { ProfileEditor } from '@/features/profile/components/profile-editor';
import { readAccount } from '@/server/session';
import { BrowserOnly } from '@/shared/ui/browser-only';

export const metadata: Metadata = { title: 'Mi perfil' };

export default async function ProfilePage() {
  return (
    <BrowserOnly>
      <ProfileEditor phone={(await readAccount()) ?? ''} />
    </BrowserOnly>
  );
}
