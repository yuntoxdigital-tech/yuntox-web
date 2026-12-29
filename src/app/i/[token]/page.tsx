import type { Metadata } from 'next';
import { readAccount } from '@/server/session';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { DraftOwner } from '@/shared/ui/draft-owner';
import { SharedLinkScreen } from './shared-link-screen';

// Who made the link opens it too, so the title does not say who sent what to whom.
const TITLE = 'Liga de YUNTOX';
const DESCRIPTION = 'Ábrela para saber de qué se trata.';

/** The same for every link, so a preview in a chat reveals nothing about the loan. */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', locale: 'es_MX', siteName: 'YUNTOX' },
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function SharedLinkPage({ params }: PageProps<'/i/[token]'>) {
  const { token } = await params;
  const account = await readAccount();
  return (
    <BrowserOnly>
      {/* Answering writes, so it is checked against the account the page was opened with. */}
      <DraftOwner account={account} />
      <SharedLinkScreen token={token} isSignedIn={account !== null} />
    </BrowserOnly>
  );
}
