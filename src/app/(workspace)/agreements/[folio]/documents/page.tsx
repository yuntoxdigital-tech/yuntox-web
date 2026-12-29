import type { Metadata } from 'next';
import { readAccount } from '@/server/session';
import { DocumentsScreen } from '../../_components/documents-screen';

export const metadata: Metadata = { title: 'Documentos del acuerdo' };

export default async function DocumentsPage({ params }: PageProps<'/agreements/[folio]/documents'>) {
  const { folio } = await params;
  return <DocumentsScreen folio={folio} phone={(await readAccount()) ?? ''} />;
}
