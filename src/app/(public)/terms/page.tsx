import type { Metadata } from 'next';
import { TERMS } from '@/features/legal/components/legal-content';
import { LegalDocument } from '@/features/legal/components/legal-document';

// Not indexed while it is a draft.
export const metadata: Metadata = {
  title: 'Términos y condiciones',
  robots: { index: false, follow: false },
};

export default function TermsPage() {
  return <LegalDocument id="terms" text={TERMS} />;
}
