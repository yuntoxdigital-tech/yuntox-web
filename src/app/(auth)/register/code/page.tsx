import type { Metadata } from 'next';
import { RegistrationStep } from '../../_components/registration-step';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Verificar número', robots: { index: false } };

export default async function RegisterCodePage({ searchParams }: PageProps<'/register/code'>) {
  return <RegistrationStep destination={readDestination((await searchParams).next)} />;
}
