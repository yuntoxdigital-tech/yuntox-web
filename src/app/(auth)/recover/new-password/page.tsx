import type { Metadata } from 'next';
import { NewPasswordForm } from '@/features/auth/components/new-password-form';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false } };

export default async function NewPasswordPage({ searchParams }: PageProps<'/recover/new-password'>) {
  return <NewPasswordForm destination={readDestination((await searchParams).next)} />;
}
