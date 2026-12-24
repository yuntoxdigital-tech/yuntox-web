'use client';

import { SignaturesCard } from '@/features/agreements/components/signatures-card';
import type { SignatureStepProps } from '@/features/agreements/components/signatures-card';
import { PARTY_LABELS } from '@/features/agreements/domain/labels';
import { canSign, requiredSignatures, toCreatorRole } from '@/features/agreements/domain/rules';
import { DigidSigningCard } from '@/features/signing/components/digid-signing-card';
import { useSigningSession } from '@/features/signing/data/signing-queries';
import { useSignatureSync } from './use-signature-sync';

/** Signs with DIGID. Without anything to sign there, shows the signatures that the agreement already has. */
export function DigidSignatures({ agreement, action }: SignatureStepProps) {
  const { folio, role, quote, counterpartyName, progress } = agreement;
  const query = useSigningSession(folio);
  useSignatureSync(agreement, action, query.data);

  const parties = requiredSignatures(agreement);
  const hasOldSignatures = query.data === null && progress.signatures.length > 0;
  if (parties.length === 0 || hasOldSignatures) {
    return <SignaturesCard agreement={agreement} />;
  }
  return (
    <DigidSigningCard
      query={query}
      folio={folio}
      terms={quote.terms}
      creatorRole={toCreatorRole(role)}
      expectedSigners={parties.map((party) => ({
        party,
        label: PARTY_LABELS[party],
        name: party === 'counterparty' ? counterpartyName : '',
      }))}
      isEnabled={parties.every((party) => canSign(agreement, party))}
    />
  );
}
