import type { Metadata, Route } from 'next';
import { redirect } from 'next/navigation';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { LoginForm } from '@/features/auth/components/login-form';
import { readAccount } from '@/server/session';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Iniciar sesión' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const destination = readDestination((await searchParams).next);
  if (await readAccount()) redirect(destination as Route);
  return (
    <>
      <AuthHeading title="Inicia sesión">Consulta y administra tus acuerdos.</AuthHeading>
      <LoginForm destination={destination} />
    </>
  );
}
