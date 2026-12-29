import type { Metadata } from 'next';
import { toCreatorRole } from '@/features/agreements/domain/rules';
import { businessDate } from '@/shared/lib/dates';
import { NewAgreementForm } from '../_components/new-agreement-form';

export const metadata: Metadata = { title: 'Crear acuerdo' };

export default async function NewAgreementPage({ searchParams }: PageProps<'/agreements/new'>) {
  const { role, quick, source } = await searchParams;
  return (
    <NewAgreementForm
      today={businessDate()}
      requestedRole={role === undefined ? null : toCreatorRole(role)}
      isQuick={quick === '1'}
      hasSimulation={source === 'simulation' || source === 'previous'}
      isReused={source === 'previous'}
    />
  );
}
