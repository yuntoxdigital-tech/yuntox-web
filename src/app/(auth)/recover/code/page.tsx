import type { Metadata } from 'next';
import { RecoveryCode } from '@/features/auth/components/recovery-code';

export const metadata: Metadata = { title: 'Verificar código', robots: { index: false } };

const RecoverCodePage = () => <RecoveryCode />;

export default RecoverCodePage;
