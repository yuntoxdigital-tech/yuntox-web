import type { Metadata } from 'next';
import { readAccount } from '@/server/session';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { ProfileScreen } from './_components/profile-screen';

export const metadata: Metadata = { title: 'Mi perfil' };

export default async function ProfilePage() {
  return (
    <BrowserOnly>
      <ProfileScreen phone={(await readAccount()) ?? ''} />
    </BrowserOnly>
  );
}
