import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { readSigningConfig } from '@/server/signing/availability';
import { IS_DEMO } from '@/shared/config/env';
import { DigidFormalizeScreen } from '../../_components/digid-formalize-screen';
import { FormalizeScreen } from '../../_components/formalize-screen';
import { ProfileRequired } from '../../_components/profile-required';

export const metadata: Metadata = { title: 'Formalizar acuerdo' };

/** Demo only: payment, evidence and signatures are simulated and must never reach the real API. */
export default async function FormalizePage({ params }: PageProps<'/agreements/[folio]/formalize'>) {
  if (!IS_DEMO) notFound();
  const { folio } = await params;
  const signing = readSigningConfig((await headers()).get('host'));
  return (
    <ProfileRequired>
      {signing ? <DigidFormalizeScreen folio={folio} /> : <FormalizeScreen folio={folio} />}
    </ProfileRequired>
  );
}
