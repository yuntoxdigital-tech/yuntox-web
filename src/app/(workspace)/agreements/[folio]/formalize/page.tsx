import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IS_DEMO } from '@/shared/config/env';
import { FormalizeScreen } from '../../_components/agreement-screens';

export const metadata: Metadata = { title: 'Formalizar acuerdo' };

/** Demo only: payment, evidence and signatures are simulated and must never reach the real API. */
export default async function FormalizePage({ params }: PageProps<'/agreements/[folio]/formalize'>) {
  if (!IS_DEMO) notFound();
  return <FormalizeScreen folio={(await params).folio} />;
}
