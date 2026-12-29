import type { Metadata } from 'next';
import { ReviewScreen } from '../../_components/review-screen';

export const metadata: Metadata = { title: 'Revisar antes de compartir' };

export default async function ReviewPage({ params }: PageProps<'/agreements/[folio]/review'>) {
  return <ReviewScreen folio={(await params).folio} />;
}
