'use client';

import type { ReactNode } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useSharedLink } from '../data/share-link-queries';
import type { LinkState, LinkView } from '../domain/share-link';
import type { Agreement } from '../domain/types';
import { OwnAgreement } from './own-agreement';
import { SharedLinkStep } from './shared-link-step';

interface Text {
  title: string;
  description: string;
}

/** One text for whoever cannot answer: it says nothing about why, nor about the loan. */
const INVALID: Text = {
  title: 'Esta liga no es válida',
  description:
    'Puede estar incompleta o haber sido modificada. Pide a quien te la envió que la comparta de nuevo.',
};

/** Answered or cancelled: one of the parties can still sign in and see it. Nothing about the loan. */
const CLOSED: Text = {
  title: 'Esta liga ya se respondió o se cerró',
  description: 'Si participas en este acuerdo, inicia sesión para verlo.',
};

/** Who made the link did not receive it, and there is nobody to ask for a new one. */
const OWN_TEXTS: Record<LinkState, Partial<Text> & Pick<Text, 'description'>> = {
  valid: {
    description:
      'La liga está vigente. Esta es tu propia liga: la respuesta le corresponde a la otra persona.',
  },
  invalid: INVALID,
  expired: {
    title: INVALID.title,
    description: 'Pasaron 30 días sin respuesta. En tu acuerdo puedes ver qué sigue.',
  },
  closed: { description: 'Ya se respondió o se cerró, así que no admite otra respuesta.' },
};

/** Nothing about the loan: no name, no amount, no folio. */
function textOf({ state, kind, folio, joinedFolio }: LinkView, hasSession: boolean): Text {
  const noun = kind === 'request' ? 'solicitud' : 'propuesta';
  if (folio) return { title: `Tu liga de ${noun} de préstamo`, ...OWN_TEXTS[state] };
  // Who answered it is not told that the link is wrong.
  if (joinedFolio)
    return { title: `Ya respondiste esta ${noun}`, description: 'El acuerdo está en tus acuerdos.' };
  // With a session, somebody who is not a party has nothing to sign in for.
  if (state === 'closed' && !hasSession) return CLOSED;
  if (state !== 'valid') return INVALID;
  return {
    title: `Te compartieron una ${noun} de préstamo`,
    description: 'La liga está vigente. YUNTOX es solo para préstamos entre personas que ya se conocen.',
  };
}

interface SharedLinkProps {
  token: string;
  isSignedIn: boolean;
  /** The proposal of who can answer it: composed outside, with what is asked of that account. */
  renderResponse: (proposal: Agreement) => ReactNode;
}

export function SharedLink({ token, isSignedIn, renderResponse }: SharedLinkProps) {
  const query = useSharedLink(token);
  return (
    <div>
      {query.isLoadingError && !query.isFetching ? <PageHeader title="No pudimos abrir la liga" /> : null}
      <QueryState query={query}>
        {(view) => {
          const hasSession = isSignedIn && !view.isSessionRejected;
          return (
            <>
              {view.proposal && view.state === 'valid' && hasSession ? (
                renderResponse(view.proposal)
              ) : (
                <div className="mx-auto max-w-xl">
                  <PageHeader {...textOf(view, hasSession)} />
                  <div className="flex flex-col items-stretch gap-3 sm:items-start">
                    <SharedLinkStep view={view} token={token} isSignedIn={hasSession} />
                  </div>
                  {view.folio && hasSession ? (
                    <div className="mt-6">
                      <OwnAgreement folio={view.folio} />
                    </div>
                  ) : null}
                </div>
              )}
              {IS_DEMO ? (
                <div className="mx-auto mt-6 max-w-xl">
                  <Notice>
                    En esta versión de prueba las ligas solo funcionan en el navegador donde se crearon y
                    dejan de funcionar al cerrar sesión.
                  </Notice>
                </div>
              ) : null}
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
