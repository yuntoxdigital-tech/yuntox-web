import type { Metadata } from 'next';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { RegisterForm } from '@/features/auth/components/register-form';

export const metadata: Metadata = { title: 'Crear cuenta' };

const RegisterPage = () => (
  <>
    <AuthHeading title="Crea tu cuenta">Solo necesitas tu número de celular y una contraseña.</AuthHeading>
    <RegisterForm />
  </>
);

export default RegisterPage;
