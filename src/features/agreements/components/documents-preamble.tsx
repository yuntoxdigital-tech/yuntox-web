'use client';

import type { ReactNode } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { Notice } from '@/shared/ui/notice';
import { canReviewDocuments, canSubmitDocuments, isSimulatedCounterparty } from '../domain/rules';
import type { Agreement } from '../domain/types';

interface DocumentsPreambleProps {
  agreement: Agreement;
  isAllowed: boolean;
  /** Asked of who delivers, before the files. */
  consent?: ReactNode;
}

const summaryOf = (isAuthorized: boolean): string =>
  [IS_DEMO ? 'Demostración: usa solo archivos ficticios' : '', isAuthorized ? 'Autorización dada' : '']
    .filter(Boolean)
    .join(' · ');

/** What is only read once stays in one line, so that the first document is at the top. */
export function DocumentsPreamble({ agreement, isAllowed, consent }: DocumentsPreambleProps) {
  const delivers = canSubmitDocuments(agreement);
  const isAuthorized = delivers && isAllowed;
  const isStandIn =
    IS_DEMO && delivers && canReviewDocuments(agreement) && isSimulatedCounterparty(agreement);
  const summary = summaryOf(isAuthorized);
  return (
    <>
      {delivers && !isAllowed ? consent : null}
      {summary ? (
        <details className="rounded-control bg-field px-[min(1rem,3vw)] text-sm">
          <summary data-consent-summary className="min-h-11 cursor-pointer py-3 font-semibold">
            {summary}
          </summary>
          <div className="space-y-3 pb-3">
            {IS_DEMO ? (
              <p className="text-muted">
                Los archivos se guardan en este navegador y se borran al cerrar sesión o al retirar tu
                autorización.
              </p>
            ) : null}
            {isStandIn ? (
              <Notice>
                Ayuda de demostración: la otra persona no respondió desde una cuenta, así que aquí subes y
                revisas por ella.
              </Notice>
            ) : null}
            {isAuthorized ? consent : null}
          </div>
        </details>
      ) : null}
    </>
  );
}
