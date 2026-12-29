import type { Metadata } from 'next';
import { PRIVACY } from '@/features/legal/components/legal-content';
import { LegalDocument } from '@/features/legal/components/legal-document';

// Not indexed while it is a draft.
export const metadata: Metadata = { title: 'Aviso de privacidad', robots: { index: false, follow: false } };

export default function PrivacyPage() {
  return <LegalDocument id="privacy" text={PRIVACY} />;
}
