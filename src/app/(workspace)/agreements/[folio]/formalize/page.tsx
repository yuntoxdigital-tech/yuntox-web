import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readSigningConfig } from '@/server/signing/availability';
import { IS_DEMO } from '@/shared/config/env';
import { DigidFormalizeScreen, FormalizeScreen } from '../../_components/agreement-screens';

export const metadata: Metadata = { title: 'Formalizar acuerdo' };

/** Demo only: payment, evidence and signatures are simulated and must never reach the real API. */
export default async function FormalizePage({ params }: PageProps<'/agreements/[folio]/formalize'>) {
  if (!IS_DEMO) notFound();
  const { folio } = await params;
  return readSigningConfig() ? <DigidFormalizeScreen folio={folio} /> : <FormalizeScreen folio={folio} />;
}
