import type { Metadata } from 'next';
import { Simulator } from '@/features/simulator/components/simulator';
import { businessDate } from '@/shared/lib/dates';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = {
  title: 'Simulador de préstamo',
  description:
    'Calcula cuotas, intereses y fechas de pago de un préstamo entre conocidos. Gratis y sin registro.',
};

export default async function SimulatorPage({ searchParams }: PageProps<'/simulator'>) {
  const { type } = await searchParams;
  return (
    <>
      <PageHeader
        title="Simulador de préstamo"
        description="Calcula cuánto, cuándo y cómo se pagaría. Gratis y sin registro."
      />
      <Simulator
        today={businessDate()}
        requestedType={type === 'financial' || type === 'popular' ? type : undefined}
      />
    </>
  );
}
