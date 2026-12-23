import type { Metadata } from 'next';
import { DetailScreen } from '../_components/detail-screen';

export const metadata: Metadata = { title: 'Detalle del acuerdo' };

export default async function AgreementPage({ params }: PageProps<'/agreements/[folio]'>) {
  return <DetailScreen folio={(await params).folio} />;
}
