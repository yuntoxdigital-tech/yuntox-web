import type { Metadata } from 'next';
import { ResultScreen } from '../../_components/result-screen';

export const metadata: Metadata = { title: 'Resultado' };

export default async function ResultPage({ params }: PageProps<'/agreements/[folio]/result'>) {
  return <ResultScreen folio={(await params).folio} />;
}
