import type { Metadata } from 'next';
import { readAccount } from '@/server/session';
import { GuarantorDataScreen } from '../../_components/guarantor-data-screen';

export const metadata: Metadata = { title: 'Datos del aval' };

export default async function GuarantorDataPage({ params }: PageProps<'/agreements/[folio]/guarantor'>) {
  const { folio } = await params;
  return <GuarantorDataScreen folio={folio} phone={(await readAccount()) ?? ''} />;
}
