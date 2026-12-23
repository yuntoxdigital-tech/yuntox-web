'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { LoanTerms } from '@/shared/domain/loan';
import type { SigningRequest, SigningSession } from '@/shared/domain/signing';
import { Card } from '@/shared/ui/card';
import { QueryState } from '@/shared/ui/query-state';
import { PrepareSigningForm } from './prepare-signing-form';
import type { ExpectedSigner } from './signers-form';
import { SIGNING_MESSAGES } from './signing-messages';
import { SigningProgress } from './signing-progress';

interface DigidSigningCardProps {
  query: UseQueryResult<SigningSession | null>;
  folio: string;
  terms: LoanTerms;
  creatorRole: SigningRequest['creatorRole'];
  expectedSigners: readonly ExpectedSigner[];
  isEnabled: boolean;
  /** Shown while no document has been prepared. */
  alternative: ReactNode;
}

export const DigidSigningCard = ({ query, folio, alternative, ...form }: DigidSigningCardProps) => (
  <Card
    title="3. Firmas"
    description="Firma electrónica en el ambiente de pruebas de DIGID, sin validez jurídica."
  >
    <QueryState query={query} messages={SIGNING_MESSAGES}>
      {(session) =>
        session ? (
          <SigningProgress session={session} folio={folio} />
        ) : (
          <div className="space-y-6">
            <PrepareSigningForm folio={folio} {...form} />
            {alternative}
          </div>
        )
      }
    </QueryState>
  </Card>
);
