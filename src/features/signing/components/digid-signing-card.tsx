'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import type { LoanTerms } from '@/shared/domain/loan';
import type { SigningParty, SigningRequest, SigningSession } from '@/shared/domain/signing';
import { afterLoading, isLoaderOpen } from '@/shared/ui/after-loading';
import { Card } from '@/shared/ui/card';
import { QueryState } from '@/shared/ui/query-state';
import { hasEnded } from '../data/signing-queries';
import { EndedSigning } from './ended-signing';
import { PrepareSigningForm } from './prepare-signing-form';
import type { ExpectedSigner } from './signers-form';
import { SIGNING_MESSAGES } from './signing-messages';
import type { SignerDetail } from './signer-item';
import { SigningProgress } from './signing-progress';

interface DigidSigningCardProps {
  query: UseQueryResult<SigningSession | null>;
  folio: string;
  terms: LoanTerms;
  creatorRole: SigningRequest['creatorRole'];
  expectedSigners: readonly ExpectedSigner[];
  isEnabled: boolean;
  ownParty: SigningParty;
  isPreparer: boolean;
  /** The documents that one signature covers, by name. */
  includes: string;
  canSignNow: boolean;
  title: string;
  details: readonly SignerDetail[];
}

export function DigidSigningCard({
  query,
  folio,
  ownParty,
  isPreparer,
  includes,
  canSignNow,
  title,
  details,
  ...form
}: DigidSigningCardProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const hasDocument = Boolean(query.data);
  // Creating or cancelling a document replaces the button that had the focus. Nothing moves on a plain visit.
  useEffect(() => {
    if (isLoaderOpen()) afterLoading(() => heading.current?.focus());
  }, [hasDocument]);

  return (
    <Card
      title={title}
      titleRef={heading}
      description={`Se firma: ${includes}. Ambiente de pruebas de DIGID, sin validez jurídica.`}
    >
      {hasEnded(query.error) ? (
        <EndedSigning folio={folio} error={query.error} canRestart={isPreparer} />
      ) : (
        <QueryState query={query} messages={SIGNING_MESSAGES}>
          {(session) =>
            session ? (
              <SigningProgress
                session={session}
                folio={folio}
                isOutdated={query.isRefetchError}
                ownParty={ownParty}
                isPreparer={isPreparer}
                canSignNow={canSignNow}
                details={details}
              />
            ) : (
              <PrepareSigningForm folio={folio} {...form} />
            )
          }
        </QueryState>
      )}
    </Card>
  );
}
