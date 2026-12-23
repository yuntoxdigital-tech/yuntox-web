import type { Metadata } from 'next';
import { NewPasswordForm } from '@/features/auth/components/new-password-form';

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false } };

const NewPasswordPage = () => <NewPasswordForm />;

export default NewPasswordPage;
