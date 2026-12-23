import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { LoginForm } from '@/features/auth/components/login-form';
import { readAccount } from '@/server/session';
import { ROUTES } from '@/shared/config/routes';
import { toInternalPath } from '@/shared/lib/internal-path';

export const metadata: Metadata = { title: 'Iniciar sesión' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next } = await searchParams;
  if (await readAccount()) redirect(ROUTES.home);
  return (
    <>
      <AuthHeading title="Inicia sesión">Consulta y administra tus acuerdos.</AuthHeading>
      <LoginForm destination={toInternalPath(typeof next === 'string' ? next : null, ROUTES.home)} />
    </>
  );
}
