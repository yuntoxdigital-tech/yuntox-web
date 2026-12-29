import { addDays, businessDate, daysBetween, startOfDay, type IsoDate } from '@/shared/lib/dates';
import { displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { nounOf, titled, type Noun } from './noun';
import { rejectionOf } from './requirements';
import {
  guarantorReview,
  lateFacts,
  missingDocuments,
  type Fact,
  guarantorFacts,
  signingFacts,
} from './notice-facts';
import {
  feeTotalCents,
  isDossierComplete,
  isFinished,
  isOwner,
  isSimulatedCounterparty,
  RESPONSE_DAYS,
  withExpiry,
} from './rules';
import { isSafeguard, SAFEGUARDS, type SafeguardId } from './safeguards';
import type { Agreement, AgreementEvent } from './types';

export const NOTICE_KINDS = [
  'accepted',
  'adjustments',
  'declined',
  'cancelled',
  'expiring',
  'expired',
  'uploaded',
  'rejected',
  'complete',
  'withdrawn',
  'paid',
  'unpaid',
  'newVersion',
  'guarantorAccepted',
  'guarantorDeclined',
  'guarantorSigned',
  'guarantorTurn',
  'guarantorCancelled',
  'late',
  'reviewGuarantor',
  'missingDocuments',
  'yourTurn',
  'formalized',
  'moneyReceived',
] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export const EXPIRY_WARNING_DAYS = 3;

export interface Notice {
  /** The same fact always gives the same id, so it is never listed twice. */
  id: string;
  kind: NoticeKind;
  folio: string;
  at: string;
  isRead: boolean;
  /** Name of the agreement. */
  name: string;
  noun: Noun;
  /** What the person on the other side is in the agreement. */
  otherRole: 'lender' | 'borrower';
  /** The reason of a rejected document, or what is missing or late. */
  detail?: string | undefined;
  /** Which document it is about. */
  document?: SafeguardId | undefined;
  /** Only for who paid. */
  amountCents?: number | undefined;
}

const ANSWERS: Partial<Record<string, NoticeKind>> = {
  accept: 'accepted',
  requestAdjustments: 'adjustments',
  decline: 'declined',
};

/** An answer or a cancellation, told to the other side. */
function answerFacts({ isInitiator, events }: Agreement): Fact[] {
  return events.flatMap(({ type, at }) => {
    const fromInitiator = type === 'cancel' ? ('cancelled' as const) : undefined;
    const kind = isInitiator ? ANSWERS[type] : fromInitiator;
    return kind ? [{ kind, at }] : [];
  });
}

/** What one saved step about a document tells the person looking, if it was the other one who did it. */
function documentFact(
  agreement: Agreement,
  { type, at, subject, reason }: AgreementEvent,
  isDelivered: boolean,
): Fact | null {
  if (!subject || !isSafeguard(subject)) return null;
  const { role, progress } = agreement;
  const fact = { at, document: subject };
  if (type === 'submitEvidence')
    return role === 'lender' && !isDelivered ? { ...fact, kind: 'uploaded' } : null;
  if (type === 'rejectEvidence') {
    const detail = reason ?? rejectionOf(progress, subject);
    return role === 'borrower' ? { ...fact, kind: 'rejected', detail } : null;
  }
  const isToldAsMissing = type === 'withdrawEvidence' && role === 'lender' && !isFinished(agreement);
  return isToldAsMissing ? { ...fact, kind: 'withdrawn' } : null;
}

/** One per document until rejected or taken back. Who reviews reads what who delivers did, and vice versa. */
function documentFacts(agreement: Agreement): Fact[] {
  // In the demo, who stands in for the other person did all of it.
  if (isSimulatedCounterparty(agreement)) return [];
  const { events } = agreement;
  const delivered = new Set<string>();
  const facts: Fact[] = [];
  for (const event of events) {
    const { type, subject = '' } = event;
    const fact = documentFact(agreement, event, delivered.has(subject));
    if (fact) facts.push(fact);
    if (type === 'submitEvidence') delivered.add(subject);
    if (type === 'rejectEvidence' || type === 'withdrawEvidence') delivered.delete(subject);
  }
  const complete = events.findLast(({ type }) => type === 'documentsComplete');
  if (complete && isDossierComplete(agreement)) facts.push({ kind: 'complete', at: complete.at });
  return facts;
}

/** Only who paid is told: the other person reads no payment text. */
function paymentFacts(agreement: Agreement): Fact[] {
  if (!isOwner(agreement)) return [];
  const amountCents = feeTotalCents(agreement);
  return agreement.events
    .filter(({ type, subject }) => type === 'payFee' && subject !== 'waived')
    .map(({ at }) => ({ kind: 'paid', at, amountCents }));
}

/** Who was invited is told about a new version once it had answered an earlier one. */
const newVersions = ({ isInitiator, events }: Agreement): Fact[] =>
  isInitiator
    ? []
    : events.flatMap(({ type, at }, index) =>
        type === 'changeTerms' && events.slice(0, index).some((event) => ANSWERS[event.type])
          ? [{ kind: 'newVersion', at } satisfies Fact]
          : [],
      );

/** What the guarantor did, told to the parties. */
function guarantorAnswers({ events }: Agreement): Fact[] {
  return events.flatMap(({ type, at, subject }): Fact[] => {
    if (type === 'acceptGuarantee') return [{ kind: 'guarantorAccepted', at }];
    if (type === 'declineGuarantee') return [{ kind: 'guarantorDeclined', at }];
    return type === 'sign' && subject === 'guarantor' ? [{ kind: 'guarantorSigned', at }] : [];
  });
}

/** What happened that this person did not do, and what time did on its own. */
function factsOf(agreement: Agreement, today: IsoDate): Fact[] {
  const current = withExpiry(agreement, today);
  if (current.role === 'guarantor') return guarantorFacts(current);
  const { isInitiator, status, updatedAt, closingReason } = current;
  const facts = [
    ...answerFacts(current),
    ...documentFacts(current),
    ...paymentFacts(current),
    ...newVersions(current),
    ...guarantorAnswers(current),
    ...signingFacts(current),
    ...guarantorReview(current),
    ...missingDocuments(current),
    ...lateFacts(current, today),
  ];
  if (closingReason === 'unpaid') facts.push({ kind: 'unpaid', at: updatedAt });
  if (!isInitiator) return facts;
  if (closingReason === 'expired') facts.push({ kind: 'expired', at: updatedAt });
  if (status === 'sent') {
    const lastDay = addDays(businessDate(new Date(updatedAt)), RESPONSE_DAYS);
    if (daysBetween(today, lastDay) <= EXPIRY_WARNING_DAYS)
      facts.push({ kind: 'expiring', at: startOfDay(addDays(lastDay, -EXPIRY_WARNING_DAYS)) });
  }
  return facts;
}

/** The notices of the agreements that a person can see, the latest first. */
export function noticesOf(agreements: readonly Agreement[], today: IsoDate): Omit<Notice, 'isRead'>[] {
  return agreements
    .flatMap((agreement) => {
      const { folio, role, isExample, quote } = agreement;
      if (isExample) return [];
      const otherRole = role === 'lender' ? ('borrower' as const) : ('lender' as const);
      return factsOf(agreement, today).map(({ kind, at, detail, document, amountCents }) => ({
        id: [folio, kind, at, document].filter(Boolean).join(':'),
        ...(detail ? { detail } : {}),
        ...(document ? { document } : {}),
        ...(amountCents ? { amountCents } : {}),
        kind,
        folio,
        at,
        name: displayName(quote.terms),
        noun: nounOf(agreement),
        otherRole,
      }));
    })
    .sort((first, second) => second.at.localeCompare(first.at));
}

export const NOTICE_FILTERS = {
  all: 'Todos',
  unread: 'No leídos',
  agreements: 'Acuerdos',
  payments: 'Pagos',
} as const;
export type NoticeFilter = keyof typeof NOTICE_FILTERS;

const PAYMENT_KINDS: readonly NoticeKind[] = ['paid', 'late'];
/** "Acuerdos" leaves out reminders and payments, which have their own filter. */
export const filterNotices = (notices: readonly Notice[], filter: NoticeFilter): Notice[] =>
  notices.filter(({ isRead, kind }) => {
    if (filter === 'unread') return !isRead;
    if (filter === 'payments') return PAYMENT_KINDS.includes(kind);
    return filter === 'all' || (kind !== 'expiring' && !PAYMENT_KINDS.includes(kind));
  });

export { groupByDay } from './notice-days';

/** The same for both reasons. */
const CANCELLED_BY_TIME: [string, string] = [
  'Solicitud cancelada',
  'La propuesta fue cancelada automáticamente. No te preocupes, puedes generar una nueva.',
];

export function noticeText({
  kind,
  noun,
  otherRole,
  detail,
  document,
  amountCents,
}: Pick<Notice, 'kind' | 'noun' | 'otherRole' | 'detail' | 'document' | 'amountCents'>): {
  title: string;
  body: string;
} {
  const other = otherRole === 'borrower' ? 'El prestatario' : 'El prestamista';
  const label = document ? SAFEGUARDS[document].label : undefined;
  const texts: Record<NoticeKind, [string, string]> = {
    // These texts say "propuesta" also for a request.
    accepted: ['Propuesta aceptada', `${other} aceptó tu propuesta. 😃 Ingresa y continúa con el proceso.`],
    adjustments: [
      'Ajustes solicitados en tu propuesta',
      `${other} vio tu propuesta y solicitó ajustes. Ponte en contacto, edita y envía de nuevo tu acuerdo.`,
    ],
    declined: [
      'Solicitud no aceptada',
      'La propuesta de tu acuerdo no fue aceptada. No te preocupes, puedes generar una nueva.',
    ],
    cancelled: [
      `${titled(noun)} cancelada`,
      `${other} canceló la ${noun}. No se generaron registros negativos.`,
    ],
    expiring: [
      `Tu ${noun} está por vencer`,
      `Faltan ${EXPIRY_WARNING_DAYS} días o menos para que venza sin respuesta.`,
    ],
    expired: CANCELLED_BY_TIME,
    uploaded: [
      'Documento cargado',
      `${other} cargó ${label ? `«${label}»` : 'un documento'}. Entra a revisarlo.`,
    ],
    rejected: [
      label ? `Documento rechazado: ${label}` : 'Documento rechazado',
      `${detail ? `Motivo: ${detail}. ` : ''}Súbelo de nuevo desde tu acuerdo.`,
    ],
    withdrawn: [
      label ? `Documento eliminado: ${label}` : 'Documento eliminado',
      `${other} retiró su autorización y lo que entregó se eliminó. El requisito vuelve a estar pendiente.`,
    ],
    paid: [
      'Pago confirmado',
      amountCents
        ? `Se confirmó tu pago de ${formatMoney(amountCents)} MXN.`
        : 'Se confirmó el pago del servicio de este acuerdo.',
    ],
    complete: ['Documentación completa', 'Todo lo solicitado para formalizar ya está cargado.'],
    // Read by both people, so it says nothing about the payment.
    unpaid: CANCELLED_BY_TIME,
    newVersion: [
      `Nueva versión de la ${noun}`,
      `${other} cambió las condiciones y te envió una versión nueva. Revísala antes de responder.`,
    ],
    // Who lends reads it as the guarantor of the other person.
    guarantorAccepted: [
      otherRole === 'borrower' ? 'El aval del prestatario aceptó' : 'Tu aval aceptó',
      'La persona propuesta como aval aceptó participar.',
    ],
    guarantorDeclined: [
      'El aval no puede participar',
      'La persona propuesta como aval no aceptó. El prestatario puede proponer a otra.',
    ],
    guarantorSigned: ['El aval firmó', 'Quedó registrada la firma del aval.'],
    guarantorTurn: ['Te toca firmar como aval', 'El acuerdo que respaldas está listo para tu firma.'],
    guarantorCancelled: ['Acuerdo cancelado', 'El acuerdo en el que participas como aval se canceló.'],
    late: ['Pago atrasado', detail ?? ''],
    reviewGuarantor: ['Revisa los datos del aval', 'El prestatario capturó los datos de su aval. Revísalos.'],
    missingDocuments: ['Faltan documentos', detail ?? ''],
    yourTurn: ['Te toca firmar', 'Revisa los documentos antes.'],
    formalized: ['Proceso concluido', 'Todas las partes firmaron y el acuerdo quedó formalizado.'],
    moneyReceived: ['Entrega del dinero confirmada', 'El prestatario confirmó que recibió el dinero.'],
  };
  const [title, body] = texts[kind];
  return { title, body };
}
