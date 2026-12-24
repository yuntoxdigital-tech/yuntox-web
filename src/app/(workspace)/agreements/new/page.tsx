import type { Metadata } from 'next';
import { toCreatorRole } from '@/features/agreements/domain/rules';
import { businessDate } from '@/shared/lib/dates';
import { NewAgreement } from '../_components/new-agreement';

export const metadata: Metadata = { title: 'Crear acuerdo' };

export default async function NewAgreementPage({ searchParams }: PageProps<'/agreements/new'>) {
  const { role, quick, source } = await searchParams;
  return (
    <NewAgreement
      today={businessDate()}
      initialRole={toCreatorRole(role)}
      isQuick={quick === '1'}
      hasSimulation={source === 'simulation'}
    />
  );
}
