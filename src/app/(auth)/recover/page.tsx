import type { Metadata } from 'next';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { RecoverForm } from '@/features/auth/components/recover-form';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Recuperar contraseña' };

export default async function RecoverPage({ searchParams }: PageProps<'/recover'>) {
  const destination = readDestination((await searchParams).next);
  return (
    <>
      <AuthHeading title="Recupera tu acceso">
        Escribe tu número. Si tiene una cuenta, recibirá un código para crear otra contraseña.
      </AuthHeading>
      <RecoverForm destination={destination} />
    </>
  );
}
