'use client';

import { useState } from 'react';
import { SignaturesCard } from '@/features/agreements/components/signatures-card';
import type { SignatureStepProps } from '@/features/agreements/components/signatures-card';
import { PARTY_LABELS } from '@/features/agreements/domain/labels';
import { canSign, requiredSignatures } from '@/features/agreements/domain/rules';
import { DigidSigningCard } from '@/features/signing/components/digid-signing-card';
import { useSigningSession } from '@/features/signing/data/signing-queries';
import { TextButton } from '@/shared/ui/text-button';
import { useSignatureSync } from './use-signature-sync';

/** Signs with DIGID, or keeps the simulated signatures when somebody prefers them. */
export function DigidSignatures({ agreement, action }: SignatureStepProps) {
  const { folio, role, quote, counterpartyName, progress } = agreement;
  const [isSimulating, setIsSimulating] = useState(false);
  const query = useSigningSession(folio);
  useSignatureSync(agreement, action, query.data);

  const parties = requiredSignatures(agreement);
  const wasSimulated = query.data === null && progress.signatures.length > 0;
  if (parties.length === 0 || isSimulating || wasSimulated) {
    return <SignaturesCard agreement={agreement} action={action} />;
  }
  return (
    <DigidSigningCard
      query={query}
      folio={folio}
      terms={quote.terms}
      creatorRole={role === 'borrower' ? 'borrower' : 'lender'}
      expectedSigners={parties.map((party) => ({
        party,
        label: PARTY_LABELS[party],
        name: party === 'counterparty' ? counterpartyName : '',
      }))}
      isEnabled={parties.every((party) => canSign(agreement, party))}
      alternative={<TextButton onClick={() => setIsSimulating(true)}>Prefiero simular las firmas</TextButton>}
    />
  );
}
