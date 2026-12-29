import type { Metadata } from 'next';
import { readSigningConfig } from '@/server/signing/availability';
import { IS_DEMO } from '@/shared/config/env';
import { ApiFormalizeScreen } from '../../_components/api-formalize-screen';
import { DigidFormalizeScreen } from '../../_components/digid-formalize-screen';
import { FormalizeScreen } from '../../_components/formalize-screen';

export const metadata: Metadata = { title: 'Formalizar acuerdo' };

/** In the demo payment and signatures are simulated; with the API they are only followed. */
export default async function FormalizePage({ params }: PageProps<'/agreements/[folio]/formalize'>) {
  const { folio } = await params;
  if (!IS_DEMO) return <ApiFormalizeScreen folio={folio} />;
  return readSigningConfig() ? <DigidFormalizeScreen folio={folio} /> : <FormalizeScreen folio={folio} />;
}
