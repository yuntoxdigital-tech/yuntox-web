'use client';

import { LinkResponse } from '@/features/agreements/components/link-response';
import { SharedLink } from '@/features/agreements/components/shared-link';
import { ConsentGate } from '@/features/legal/components/consent-gate';
import { SharerProvider } from '../../_sharer/sharer-provider';

/** The link, plus what answering it needs from the account: the accepted documents and the profile. */
export const SharedLinkScreen = ({ token, isSignedIn }: { token: string; isSignedIn: boolean }) => (
  <SharedLink
    token={token}
    isSignedIn={isSignedIn}
    renderResponse={(proposal) => (
      <ConsentGate>
        <SharerProvider purpose="respond">
          <LinkResponse token={token} proposal={proposal} />
        </SharerProvider>
      </ConsentGate>
    )}
  />
);
