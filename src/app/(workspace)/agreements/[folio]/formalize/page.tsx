import type { Metadata } from 'next';
import { FormalizeScreen } from '../../_components/agreement-screens';

export const metadata: Metadata = { title: 'Formalizar acuerdo' };

export default async function FormalizePage({ params }: PageProps<'/agreements/[folio]/formalize'>) {
  return <FormalizeScreen folio={(await params).folio} />;
}
