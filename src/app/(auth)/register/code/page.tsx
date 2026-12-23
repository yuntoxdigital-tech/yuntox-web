import type { Metadata } from 'next';
import { RegistrationCode } from '@/features/auth/components/registration-code';

export const metadata: Metadata = { title: 'Verificar número', robots: { index: false } };

const RegisterCodePage = () => <RegistrationCode />;

export default RegisterCodePage;
