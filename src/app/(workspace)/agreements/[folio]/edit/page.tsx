import type { Metadata } from 'next';
import { EditScreen } from '../../_components/agreement-screens';

export const metadata: Metadata = { title: 'Modificar acuerdo' };

export default async function EditPage({ params }: PageProps<'/agreements/[folio]/edit'>) {
  return <EditScreen folio={(await params).folio} />;
}
