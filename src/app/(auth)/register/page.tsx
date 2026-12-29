import type { Metadata } from 'next';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { RegisterForm } from '@/features/auth/components/register-form';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Crear cuenta' };

export default async function RegisterPage({ searchParams }: PageProps<'/register'>) {
  return (
    <>
      <AuthHeading title="Crea tu cuenta">Solo necesitas tu número de celular y una contraseña.</AuthHeading>
      <RegisterForm destination={readDestination((await searchParams).next)} />
    </>
  );
}
