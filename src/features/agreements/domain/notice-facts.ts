/** The notices that come from where an agreement stands, not from one step of its history. */
import { addDays, formatDate, startOfDay, type IsoDate } from '@/shared/lib/dates';
import type { Notice } from './notices';
import { signedDocumentNames } from './requirements';
import {
  isDelivered,
  isNextInstallmentOverdue,
  isSignatureDue,
  isSimulatedCounterparty,
  needsGuarantor,
  nextInstallment,
  ownPartyOf,
  requiredEvidence,
} from './rules';
import { SAFEGUARDS } from './safeguards';
import type { Agreement } from './types';

export type Fact = Pick<Notice, 'kind' | 'at' | 'detail' | 'document' | 'amountCents'>;

/** Both parties are told, once for each installment that passed its date. */
export function lateFacts(agreement: Agreement, today: IsoDate): Fact[] {
  const next = nextInstallment(agreement);
  if (!next || !isNextInstallmentOverdue(agreement, today)) return [];
  const detail = `La cuota ${next.number} de ${agreement.quote.installments.length} venció el ${formatDate(next.date)} y no está registrada como pagada.`;
  return [{ kind: 'late', at: startOfDay(addDays(next.date, 1)), detail }];
}

/** The data of the guarantor that the borrower wrote when it accepted. */
export function guarantorReview(agreement: Agreement): Fact[] {
  const { role, isInitiator, guarantorContact, events } = agreement;
  const accepted = events.findLast(({ type }) => type === 'accept');
  const isForMe = role === 'lender' && isInitiator && !isSimulatedCounterparty(agreement);
  if (!isForMe || !accepted || !needsGuarantor(agreement) || !guarantorContact) return [];
  return [{ kind: 'reviewGuarantor', at: accepted.at }];
}

/** Paid with documents pending. Who delivers is told what is missing, and nothing about the payment. */
export function missingDocuments(agreement: Agreement): Fact[] {
  const { role, status, progress, events } = agreement;
  const paid = events.findLast(({ type }) => type === 'payFee');
  const names = signedDocumentNames(agreement);
  if (role !== 'borrower' || status !== 'accepted' || !progress.feePaidWith || !paid || !names) return [];
  const missing = requiredEvidence(agreement).filter((id) => !isDelivered(agreement, id));
  if (!missing.length) return [];
  const detail = `Faltan documentos para generar el ${names}. Súbelos para continuar. ${missing.length > 1 ? 'Faltan' : 'Falta'}: ${missing.map((id) => SAFEGUARDS[id].label).join(', ')}.`;
  return [{ kind: 'missingDocuments', at: paid.at, detail }];
}

/**
 * Everybody is told when the documents are ready for their signature and when the agreement
 * is formalized; who lent, when the other person received the money.
 */
export function signingFacts(agreement: Agreement): Fact[] {
  const { role, events, updatedAt } = agreement;
  const last = (wanted: string) => events.findLast(({ type }) => type === wanted)?.at;
  const facts: Fact[] = [];
  if (isSignatureDue(agreement, ownPartyOf(agreement)))
    facts.push({
      kind: role === 'guarantor' ? 'guarantorTurn' : 'yourTurn',
      at: last('prepareDocuments') ?? updatedAt,
    });
  const formalized = last('formalize');
  if (formalized) facts.push({ kind: 'formalized', at: formalized });
  const received = last('confirmDisbursement');
  if (received && role === 'lender' && !isSimulatedCounterparty(agreement))
    facts.push({ kind: 'moneyReceived', at: received });
  return facts;
}

/** When it was cancelled, by somebody or because the formalization was not completed in time. */
const cancellations = ({ closingReason, updatedAt, events }: Agreement): string[] =>
  closingReason === 'unpaid'
    ? [updatedAt]
    : events.filter(({ type }) => type === 'cancel').map(({ at }) => at);

/** The guarantor is told about its signature and when the agreement is cancelled. */
export function guarantorFacts(agreement: Agreement): Fact[] {
  return [
    ...signingFacts(agreement),
    ...cancellations(agreement).map((at) => ({ kind: 'guarantorCancelled' as const, at })),
  ];
}
