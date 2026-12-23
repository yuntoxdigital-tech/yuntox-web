import type { Metadata } from 'next';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { RecoverForm } from '@/features/auth/components/recover-form';

export const metadata: Metadata = { title: 'Recuperar contraseña' };

const RecoverPage = () => (
  <>
    <AuthHeading title="Recupera tu acceso">
      Escribe tu número. Si tiene una cuenta, recibirá un código para crear otra contraseña.
    </AuthHeading>
    <RecoverForm />
  </>
);

export default RecoverPage;
