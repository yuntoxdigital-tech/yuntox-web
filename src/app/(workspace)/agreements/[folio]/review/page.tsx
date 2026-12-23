import type { Metadata } from 'next';
import { ReviewScreen } from '../../_components/agreement-screens';

export const metadata: Metadata = { title: 'Revisar propuesta' };

export default async function ReviewPage({ params }: PageProps<'/agreements/[folio]/review'>) {
  return <ReviewScreen folio={(await params).folio} />;
}
