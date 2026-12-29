import type { Metadata } from 'next';
import { RecoveryCode } from '@/features/auth/components/recovery-code';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Verificar código', robots: { index: false } };

export default async function RecoverCodePage({ searchParams }: PageProps<'/recover/code'>) {
  return <RecoveryCode destination={readDestination((await searchParams).next)} />;
}
