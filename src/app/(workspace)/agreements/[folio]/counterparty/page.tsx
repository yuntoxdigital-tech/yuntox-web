import type { Metadata } from 'next';
import { CounterpartyScreen } from '../../_components/counterparty-screen';

export const metadata: Metadata = { title: 'Responder' };

/** Where the other party answers a later version, from its own list. */
export default async function CounterpartyPage({ params }: PageProps<'/agreements/[folio]/counterparty'>) {
  return <CounterpartyScreen folio={(await params).folio} />;
}
