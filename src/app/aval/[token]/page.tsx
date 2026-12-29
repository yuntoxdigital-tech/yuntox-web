import type { Metadata } from 'next';
import { readAccount } from '@/server/session';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { DraftOwner } from '@/shared/ui/draft-owner';
import { InvitationScreen } from './invitation-screen';

const TITLE = 'Invitación de YUNTOX';
const DESCRIPTION = 'Ábrela para saber de qué se trata.';

/** The same for every link, so a preview in a chat reveals nothing about the loan or the people. */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', locale: 'es_MX', siteName: 'YUNTOX' },
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function GuarantorInvitationPage({ params }: PageProps<'/aval/[token]'>) {
  const { token } = await params;
  const account = await readAccount();
  return (
    <BrowserOnly>
      <DraftOwner account={account} />
      <div className="mx-auto max-w-xl">
        <InvitationScreen token={token} account={account} />
      </div>
    </BrowserOnly>
  );
}
