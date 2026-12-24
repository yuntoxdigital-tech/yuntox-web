'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import type { LoanTerms } from '@/shared/domain/loan';
import type { SigningRequest, SigningSession } from '@/shared/domain/signing';
import { afterLoading, isLoaderOpen } from '@/shared/ui/after-loading';
import { Card } from '@/shared/ui/card';
import { QueryState } from '@/shared/ui/query-state';
import { hasEnded } from '../data/signing-queries';
import { EndedSigning } from './ended-signing';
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
  /** Shown while there is no document to sign, also when DIGID fails. */
  alternative: ReactNode;
}

export function DigidSigningCard({ query, folio, alternative, ...form }: DigidSigningCardProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const hasDocument = Boolean(query.data);
  // Creating or cancelling a document replaces the button that had the focus. Nothing moves on a plain visit.
  useEffect(() => {
    if (isLoaderOpen()) afterLoading(() => title.current?.focus());
  }, [hasDocument]);

  return (
    <Card
      title="3. Firmas"
      titleRef={title}
      description="Firma electrónica en el ambiente de pruebas de DIGID, sin validez jurídica."
    >
      {hasEnded(query.error) ? (
        <EndedSigning folio={folio} error={query.error} />
      ) : (
        <QueryState query={query} messages={SIGNING_MESSAGES}>
          {(session) =>
            session ? (
              <SigningProgress session={session} folio={folio} isOutdated={query.isRefetchError} />
            ) : (
              <PrepareSigningForm folio={folio} {...form} />
            )
          }
        </QueryState>
      )}
      {query.data || query.isPending ? null : <div className="mt-6">{alternative}</div>}
    </Card>
  );
}
