'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

import { signaturesTitle, SignaturesCard } from '@/features/agreements/components/signatures-card';
import { signedAt } from '@/features/agreements/components/signed-at';
import { useSignedNotice } from '@/features/agreements/components/use-signed-notice';
import { SigningReadingPanel } from '@/features/agreements/components/signing-reading-panel';
import { useSigningReading } from '@/features/agreements/components/use-signing-reading';
import type { SignatureStepProps } from '@/features/agreements/components/signatures-card';
import { useToday } from '@/features/agreements/data/use-today';
import { partyLabel } from '@/features/agreements/domain/labels';
import { participants } from '@/features/agreements/domain/party-names';
import {
  canSign,
  ownPartyOf,
  requiredSignatures,
  signableDocuments,
  toCreatorRole,
} from '@/features/agreements/domain/rules';
import { isSigningOverdue } from '@/features/agreements/domain/signing-deadline';
import { DigidSigningCard } from '@/features/signing/components/digid-signing-card';
import { useSigningSession } from '@/features/signing/data/signing-queries';
import { useProfile } from '@/features/profile/data/profile-queries';
import type { Profile } from '@/features/profile/domain/profile';
import { ROUTES } from '@/shared/config/routes';
import type { KeyValue } from '@/shared/ui/key-values';
import { useSignatureSync } from './use-signature-sync';

/** The official data that go into the documents. */
const officialData = (profile: Profile): KeyValue[] => [
  ['Tu RFC', profile.rfc],
  ['Tu CURP', profile.curp],
  [
    'Tu domicilio',
    `${profile.street}, ${profile.neighborhood}, C.P. ${profile.postalCode}, ${profile.city}, ${profile.state}`,
  ],
];

/** Signs with DIGID. Without anything to sign there, shows the signatures that the agreement already has. */
export function DigidSignatures({ agreement, action }: SignatureStepProps) {
  const { folio, role, quote, counterpartyName, progress } = agreement;
  const own = ownPartyOf(agreement);
  const query = useSigningSession(folio, own);
  const today = useToday();
  const router = useRouter();
  const showClosing = useCallback(() => router.replace(ROUTES.result(folio)), [router, folio]);
  useSignatureSync(agreement, action, query, showClosing);
  useSignedNotice(agreement, progress.signatures.includes('guarantor'));
  const profile = useProfile().data;

  const reading = useSigningReading(agreement);
  const parties = requiredSignatures(agreement);
  // Read before signing: offered while this person still has to sign.
  const panel = canSign(agreement, own) ? (
    <SigningReadingPanel
      agreement={agreement}
      reading={reading}
      // Official data are only shown to whom they belong.
      ownData={agreement.role === 'guarantor' && profile ? officialData(profile) : undefined}
    />
  ) : null;
  // Signed before the document was recorded, and this browser does not have it.
  const hasOldSignatures =
    query.data === null && progress.document === undefined && progress.signatures.length > 0;
  // Who started prepares the signing: the others would start a second document, so they wait for it.
  const isPreparer = agreement.isInitiator;
  if (parties.length === 0 || hasOldSignatures || (!isPreparer && query.data === null)) {
    return (
      <>
        {panel}
        <SignaturesCard agreement={agreement} />
      </>
    );
  }
  return (
    <>
      {panel}
      <DigidSigningCard
        query={query}
        folio={folio}
        terms={quote.terms}
        creatorRole={toCreatorRole(role)}
        expectedSigners={parties.map((party) => ({
          party,
          label: partyLabel(party, agreement),
          name: party === 'counterparty' ? counterpartyName : '',
        }))}
        isEnabled={parties.every((party) => canSign(agreement, party))}
        ownParty={own}
        title={signaturesTitle(agreement)}
        details={participants(agreement).map(({ party, role: part }) => ({
          party,
          role: part,
          signedAt: signedAt(agreement, party),
        }))}
        isPreparer={isPreparer}
        documents={signableDocuments(agreement)}
        canSignNow={reading.isReady && !isSigningOverdue(agreement, today)}
      />
    </>
  );
}
