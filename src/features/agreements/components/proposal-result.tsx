'use client';

import { ArrowRight, Info } from 'lucide-react';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { displayName } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { ButtonLink } from '@/shared/ui/button-link';
import { TextLink } from '@/shared/ui/text-link';
import { nounOf, titled } from '../domain/noun';
import { currentStatus, isOwner, PAYMENT_DAYS, RESPONSE_DAYS } from '../domain/rules';
import { isReinforced } from '../domain/safeguards';
import { resultOf, type AgreementResult } from '../domain/stage';
import type { Agreement } from '../domain/types';
import { FORMALIZATION_PENDING, noEmailInDemo } from './formalization-texts';
import { NewProposalActions, type NewProposalProps } from './new-proposal-actions';
import { NextSteps } from './next-steps';
import { ResultHeader } from './result-header';
import { StatusBadge } from './status-badge';
import { UnavailableStep } from './unavailable-step';

interface Copy {
  eyebrow: string;
  title: string;
  text: string;
  note: string;
}

const NO_COMMITMENT = 'No se generó ningún compromiso legal entre las partes.';

/** Cancelled by time: one screen, and only the reason changes. */
const byTime = (reason: string): Copy => ({
  eyebrow: 'Propuesta cancelada',
  title: 'Solicitud cancelada',
  text: `Esta propuesta superó los ${reason} y fue cancelada automáticamente. Puedes crear una nueva cuando lo necesites.`,
  note: NO_COMMITMENT,
});

/**
 * One screen for each outcome, with texts that say "propuesta" also for a request.
 * None of them talks about money beyond the loan itself.
 */
const COPY: Record<AgreementResult, (agreement: Agreement) => Copy> = {
  accepted: ({ counterpartyName, safeguards }) => {
    const isTrust = !isReinforced(safeguards);
    return {
      eyebrow: 'Propuesta aceptada',
      title: '¡Aceptaron tu propuesta!',
      text: isTrust
        ? `${counterpartyName} aceptó tu propuesta y el acuerdo ya está activo.`
        : `${counterpartyName} aceptó tu propuesta. El acuerdo está listo para continuar con la formalización.`,
      note: isTrust
        ? 'Acuerdo de confianza creado con éxito. Revisa y da seguimiento a tus fechas de pago en Mis Acuerdos.'
        : `${FORMALIZATION_PENDING}.${IS_DEMO ? ` ${noEmailInDemo('continúa desde el detalle del acuerdo')}` : ''}`,
    };
  },
  adjustments: ({ counterpartyName, adjustmentComment }) => ({
    eyebrow: 'Creado - Ajustes solicitados',
    title: 'Ajustes solicitados',
    text: `${counterpartyName} pidió cambios en tu propuesta, contáctala y modifica las condiciones y reenvíala para su confirmación.${
      adjustmentComment ? ` Su comentario: «${adjustmentComment}»` : ''
    }`,
    note: 'Tus condiciones anteriores se conservarán intactas hasta que envíes los nuevos ajustes.',
  }),
  declined: ({ role }) => ({
    eyebrow: 'Solicitud no aceptada',
    title: 'Solicitud no aceptada',
    text: 'La persona a la que enviaste el acuerdo declinó la propuesta. El proceso quedó cancelado y puedes realizar una nueva solicitud cuando lo desees.',
    // One text for who lends and another for who borrows.
    note:
      role === 'borrower'
        ? 'No se generaron registros negativos para ninguna de las partes.'
        : 'No se generaron registros formales para ninguna de las partes.',
  }),
  cancelled: (agreement) => ({
    eyebrow: `${titled(nounOf(agreement))} cancelada`,
    title: `${titled(nounOf(agreement))} cancelada`,
    text: `Cancelaste esta ${nounOf(agreement)}. Puedes crear una nueva cuando lo necesites.`,
    note: NO_COMMITMENT,
  }),
  expired: () => byTime(`${RESPONSE_DAYS} días sin respuesta`),
  unpaid: () => byTime(`${PAYMENT_DAYS} días sin completar la formalización`),
};

type ProposalResultProps = NewProposalProps & { agreement: Agreement };

export function ProposalResult({ agreement, ...proposal }: ProposalResultProps) {
  const { folio, quote } = agreement;
  const today = businessDate();
  const result = resultOf(agreement, today);
  if (!result) return <UnavailableStep folio={folio} />;
  // The name given by whoever answered says more than the one typed when the proposal was written.
  const known = { ...agreement, counterpartyName: agreement.responderName ?? agreement.counterpartyName };
  const { eyebrow, title, text, note } = COPY[result](known);
  const detail = ROUTES.agreement(folio);
  // Starting again belongs to who started it; the other person can also read the 15 days.
  const isClosed = !['accepted', 'adjustments'].includes(result) && isOwner(agreement);

  return (
    <div className="mx-auto max-w-xl">
      <ResultHeader result={result} label={eyebrow} title={title} text={text} />
      <div className="space-y-4">
        <section
          aria-labelledby="result-concept"
          className="rounded-card border border-violet bg-field p-[min(1.25rem,6vw)] sm:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="result-concept" className="text-xs font-semibold tracking-wide text-muted uppercase">
                Concepto y monto
              </h2>
              <p className="mt-1 font-extrabold wrap-anywhere">{displayName(quote.terms)}</p>
            </div>
            {/* The size gives way before the figure is cut in two, and still grows with the text size. */}
            <p className="text-[clamp(1.125rem,6vw,1.5rem)] font-extrabold text-primary tabular-nums">
              <span className="whitespace-nowrap">{formatMoney(quote.terms.principalCents)}</span> MXN
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">Folio {folio}</p>
            {result === 'adjustments' ? null : <StatusBadge status={currentStatus(agreement, today)} />}
          </div>
          <p className="mt-4 flex flex-wrap items-start gap-2 rounded-control bg-white p-3 text-sm leading-relaxed text-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 basis-40">{note}</span>
          </p>
        </section>
        {result === 'accepted' ? <NextSteps folio={folio} safeguards={agreement.safeguards} /> : null}
        {isClosed ? <NewProposalActions {...proposal} /> : null}
        {result === 'accepted' ? (
          <ButtonLink href={detail} trailingIcon={ArrowRight} fullWidth>
            Ver detalle del acuerdo
          </ButtonLink>
        ) : null}
        {result === 'adjustments' ? (
          <ButtonLink href={ROUTES.edit(folio)} trailingIcon={ArrowRight} fullWidth>
            Modificar propuesta
          </ButtonLink>
        ) : null}
        <p className="text-center">
          {result === 'adjustments' ? (
            <TextLink href={detail}>Ver detalle del acuerdo</TextLink>
          ) : (
            <TextLink href={ROUTES.agreements}>Ir a Mis acuerdos</TextLink>
          )}
        </p>
      </div>
    </div>
  );
}
