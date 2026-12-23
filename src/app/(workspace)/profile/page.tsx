import type { Metadata } from 'next';
import { ProfileEditor } from '@/features/profile/components/profile-editor';
import { readAccount } from '@/server/session';

export const metadata: Metadata = { title: 'Mi perfil' };

export default async function ProfilePage() {
  return <ProfileEditor phone={(await readAccount()) ?? ''} />;
}
