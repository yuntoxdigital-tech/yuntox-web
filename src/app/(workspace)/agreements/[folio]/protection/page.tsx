import type { Metadata } from 'next';
import { ProtectionScreen } from '../../_components/agreement-screens';

export const metadata: Metadata = { title: 'Respaldos' };

export default async function ProtectionPage({ params }: PageProps<'/agreements/[folio]/protection'>) {
  return <ProtectionScreen folio={(await params).folio} />;
}
