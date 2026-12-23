import type { Metadata } from 'next';
import { EditScreen } from '../../_components/edit-screen';

export const metadata: Metadata = { title: 'Modificar acuerdo' };

export default async function EditPage({ params }: PageProps<'/agreements/[folio]/edit'>) {
  return <EditScreen folio={(await params).folio} />;
}
