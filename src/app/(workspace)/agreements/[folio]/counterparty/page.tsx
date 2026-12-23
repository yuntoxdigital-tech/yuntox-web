import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IS_DEMO } from '@/shared/config/env';
import { CounterpartyScreen } from '../../_components/counterparty-screen';

export const metadata: Metadata = { title: 'Vista de la contraparte' };

/** Demo only: in production the other person answers from their own account. */
export default async function CounterpartyPage({ params }: PageProps<'/agreements/[folio]/counterparty'>) {
  if (!IS_DEMO) notFound();
  return <CounterpartyScreen folio={(await params).folio} />;
}
