import type { Metadata } from 'next';
import { DetailScreen } from '../_components/agreement-screens';

export const metadata: Metadata = { title: 'Detalle del acuerdo' };

export default async function AgreementPage({ params }: PageProps<'/agreements/[folio]'>) {
  return <DetailScreen folio={(await params).folio} />;
}
