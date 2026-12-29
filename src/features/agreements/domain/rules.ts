import { IS_DEMO } from '@/shared/config/env';
import type { SigningParty } from '@/shared/domain/signing';
import type { Installment } from '@/shared/domain/loan';
import { addDays, businessDate, daysBetween, startOfDay, type IsoDate } from '@/shared/lib/dates';
import { formalizationFee } from './formalization-fee';
import { creatorRole } from './noun';
import {
  guarantorContactSchema,
  isReinforced,
  ofKind,
  pledgeSchema,
  SAFEGUARDS,
  withRequired,
  type SafeguardId,
} from './safeguards';
import type { Agreement, AgreementProtection, AgreementStatus, CreatorRole } from './types';

const OPERATIONAL_STATUSES: readonly AgreementStatus[] = ['formalized', 'active', 'late', 'settled'];

export const isOperational = ({ status }: Agreement): boolean => OPERATIONAL_STATUSES.includes(status);
export const isRunning = ({ status }: Agreement): boolean => status === 'active' || status === 'late';
export const isClosed = ({ status }: Agreement): boolean => status === 'declined' || status === 'cancelled';

/** Nothing is left to do, only to read what was asked for and what was delivered. */
export const isFinished = (agreement: Agreement): boolean =>
  isClosed(agreement) || agreement.status === 'settled';

/** With a contract or a promissory note DIGID verifies the identification, so no file is asked for. */
export const isVerifiedWhenSigning = ({ safeguards }: Agreement, id: SafeguardId): boolean =>
  id === 'officialId' && ofKind(safeguards, 'document').length > 0;
export const requiredEvidence = (agreement: Agreement): SafeguardId[] =>
  ofKind(agreement.safeguards, 'evidence').filter((id) => !isVerifiedWhenSigning(agreement, id));
export const signableDocuments = ({ safeguards }: Agreement): SafeguardId[] => ofKind(safeguards, 'document');
export const needsGuarantor = ({ safeguards }: Agreement): boolean => safeguards.includes('guarantor');

export const feeTotalCents = ({ safeguards, quote }: Agreement): number =>
  isReinforced(safeguards) ? formalizationFee(quote.terms.principalCents).totalCents : 0;

export function requiredSignatures(agreement: Agreement): SigningParty[] {
  if (!isReinforced(agreement.safeguards)) return [];
  return needsGuarantor(agreement) ? ['creator', 'counterparty', 'guarantor'] : ['creator', 'counterparty'];
}

/** Delivered and not rejected. `verifiedEvidence` only comes from records saved while approving existed. */
export const isDelivered = ({ progress }: Agreement, id: SafeguardId): boolean =>
  progress.submittedEvidence.includes(id) || progress.verifiedEvidence.includes(id);
export const isDocumentsComplete = (agreement: Agreement): boolean =>
  requiredEvidence(agreement).every((id) => isDelivered(agreement, id));

export const isGuarantorReady = (agreement: Agreement): boolean =>
  !needsGuarantor(agreement) || agreement.progress.guarantor === 'confirmed';

export function isSafeguardReady(agreement: Agreement, id: SafeguardId): boolean {
  switch (SAFEGUARDS[id].kind) {
    case 'evidence':
      return isVerifiedWhenSigning(agreement, id) ? isOperational(agreement) : isDelivered(agreement, id);
    case 'document':
      return isOperational(agreement);
    case 'guarantor':
      return agreement.progress.guarantor === 'confirmed';
    case 'asset':
      return isOperational(agreement);
  }
}

export const isFeeSettled = (agreement: Agreement): boolean =>
  feeTotalCents(agreement) === 0 || agreement.progress.feePaidWith !== null;

/** Delivered everything and the guarantor gave its data: nothing is left to ask for. */
export const isDossierComplete = (agreement: Agreement): boolean =>
  isDocumentsComplete(agreement) && isGuarantorReady(agreement);

export const isFullySigned = (agreement: Agreement): boolean =>
  requiredSignatures(agreement).every((party) => agreement.progress.signatures.includes(party));

/** The other person's name, as written by who starts the agreement. */
export function counterpartyNameError(name: string): string | undefined {
  const length = name.trim().length;
  if (length < 2) return 'Escribe el nombre de la otra persona.';
  return length > 80 ? 'Usa hasta 80 caracteres.' : undefined;
}

/** The side of whoever creates an agreement. Anything unknown is the default, to lend. */
export const toCreatorRole = (role: unknown): CreatorRole => (role === 'borrower' ? 'borrower' : 'lender');

/** The guarantor can read the agreement, not change it. */
export const canOperate = ({ role }: Agreement): boolean => role !== 'guarantor';

/** Only who started it corrects or cancels it. */
export const isOwner = (agreement: Agreement): boolean => canOperate(agreement) && agreement.isInitiator;

/** Sharing, the first time or again, belongs to who started it. */
export const canShare = (agreement: Agreement): boolean =>
  isOwner(agreement) && (agreement.status === 'draft' || agreement.status === 'sent');

/** The other person asked for changes and it is up to the owner to make them. */
export const isAwaitingCorrection = (agreement: Agreement): boolean =>
  isOwner(agreement) && agreement.status === 'adjustmentsRequested';

/** Shown as "Creado": the other person has not accepted yet. */
const OPEN_STATUSES: readonly AgreementStatus[] = ['draft', 'sent', 'adjustmentsRequested'];

export const canEditTerms = (agreement: Agreement): boolean =>
  isOwner(agreement) && OPEN_STATUSES.includes(agreement.status);
/** Saved on their own only before sharing. Afterwards they are part of a new version. */
export const canEditSafeguards = (agreement: Agreement): boolean =>
  isOwner(agreement) && agreement.status === 'draft';

/** Statuses that share a label are filtered as one. */
export const listedStatus = (status: AgreementStatus): AgreementStatus => {
  if (OPEN_STATUSES.includes(status)) return 'sent';
  return status === 'declined' ? 'cancelled' : status;
};

/** Whether who asks for the loan still has to describe the guarantor or the pledge. */
export function isMissingSupport(
  role: Agreement['role'],
  { safeguards, guarantorContact, pledge }: AgreementProtection,
): boolean {
  if (role !== 'borrower') return false;
  const needs = withRequired(safeguards);
  return (
    (needs.includes('guarantor') && !guarantorContactSchema.safeParse(guarantorContact).success) ||
    (needs.includes('pledge') && !pledgeSchema.safeParse(pledge).success)
  );
}
/** Only who started it sees the cost of the service, and pays it, with or without the documents. */
export const canPayFee = (agreement: Agreement): boolean =>
  isOwner(agreement) &&
  agreement.status === 'accepted' &&
  !isFeeSettled(agreement) &&
  !agreement.progress.paymentPending;
/** Who is waited for to complete the formalization, as who was invited reads it. */
export const formalizationPendingOn = (agreement: Agreement): 'prestamista' | 'prestatario' | null => {
  const isWaiting = !agreement.isInitiator && canOperate(agreement) && agreement.status === 'accepted';
  if (!isWaiting || isFeeSettled(agreement)) return null;
  return creatorRole(agreement) === 'borrower' ? 'prestatario' : 'prestamista';
};
/** Days the invitation of a guarantor waits. */
export const INVITATION_DAYS = 30;

export const isInvitationExpired = ({ progress }: Agreement, today: IsoDate): boolean =>
  progress.guarantor === 'invited' &&
  progress.invitation !== undefined &&
  daysBetween(progress.invitation.sentOn, today) > INVITATION_DAYS;

/** Nobody can be waited for: it declined, ran out of time or was never described. */
export const isGuarantorGone = (agreement: Agreement, today: IsoDate): boolean =>
  agreement.progress.guarantor === 'declined' ||
  isInvitationExpired(agreement, today) ||
  (agreement.progress.guarantor === 'pending' &&
    agreement.guarantorContact === undefined &&
    isFeeSettled(agreement));

/**
 * Following the guarantor belongs to who borrows, once both accepted and the service is paid. The demo lets who
 * started stand in while nobody real answered.
 */
export const canManageGuarantor = (agreement: Agreement): boolean =>
  actsAs(agreement, 'borrower') &&
  agreement.status === 'accepted' &&
  needsGuarantor(agreement) &&
  isFeeSettled(agreement) &&
  !agreement.progress.signatures.includes('guarantor');

/** Somebody is described and has not answered. */
export const canInviteAgain = ({ progress, guarantorContact }: Agreement): boolean =>
  progress.guarantor === 'invited' || (progress.guarantor === 'pending' && guarantorContact !== undefined);

/** The parties record what the provider reports; the guarantor, only its own signature. */
export const canSign = (agreement: Agreement, party: SigningParty): boolean =>
  (canOperate(agreement) || party === 'guarantor') &&
  agreement.status === 'accepted' &&
  isDocumentsComplete(agreement) &&
  isGuarantorReady(agreement) &&
  isFeeSettled(agreement) &&
  requiredSignatures(agreement).includes(party) &&
  !agreement.progress.signatures.includes(party);
/** The provider can make the documents: everything they are made with is there. */
export const canPrepareDocuments = (agreement: Agreement): boolean =>
  agreement.status === 'accepted' &&
  isDossierComplete(agreement) &&
  isFeeSettled(agreement) &&
  requiredSignatures(agreement).length > 0;
/** Signatures saved before the document was recorded stand for it. */
export const isDocumentPrepared = ({ progress }: Agreement): boolean =>
  progress.document !== undefined || progress.signatures.length > 0;
/** It is this person's turn: nobody is asked to sign what does not exist yet. */
export const isSignatureDue = (agreement: Agreement, party: SigningParty): boolean =>
  isDocumentPrepared(agreement) && canSign(agreement, party);
export const canFormalize = (agreement: Agreement): boolean =>
  canOperate(agreement) &&
  agreement.status === 'accepted' &&
  isDocumentsComplete(agreement) &&
  isGuarantorReady(agreement) &&
  isFeeSettled(agreement) &&
  isFullySigned(agreement);

/** Which signature of the agreement belongs to who is looking. */
export const ownPartyOf = ({ role, isInitiator }: Pick<Agreement, 'role' | 'isInitiator'>): SigningParty => {
  if (role === 'guarantor') return 'guarantor';
  return isInitiator ? 'creator' : 'counterparty';
};

/**
 * Provisional: who asked for a loan has not confirmed receiving the money, so installments that the
 * other person registered do not take the cancellation away. Only a trust agreement runs without confirming it.
 */
const isUnconfirmedRequest = (agreement: Agreement): boolean =>
  agreement.role === 'borrower' && isRunning(agreement);

/** Cancelling is possible until the service fee is paid. */
export function canCancel(agreement: Agreement): boolean {
  const { feePaidWith, paymentPending } = agreement.progress;
  if (!isOwner(agreement) || feePaidWith !== null || paymentPending) return false;
  // Whoever answers first becomes the other party: who started it can still undo that before anything is paid.
  const isUnpaidTrust =
    !isReinforced(agreement.safeguards) &&
    agreement.responderName !== undefined &&
    (isUnconfirmedRequest(agreement) ||
      (agreement.status === 'active' && agreement.progress.paidInstallments === 0));
  if (isUnpaidTrust) return true;
  return ['draft', 'sent', 'adjustmentsRequested', 'accepted'].includes(agreement.status);
}

export const nextInstallment = ({ quote, progress }: Agreement) =>
  quote.installments[progress.paidInstallments];

/** By its date only: a mark made by hand keeps the status, without saying that a later date passed. */
export function isInstallmentOverdue(
  agreement: Agreement,
  { number, date }: Pick<Installment, 'number' | 'date'>,
  today: IsoDate,
): boolean {
  const { paidInstallments } = agreement.progress;
  if (!isRunning(agreement) || number <= paidInstallments) return false;
  return date < today;
}

export function isNextInstallmentOverdue(agreement: Agreement, today: IsoDate): boolean {
  const next = nextInstallment(agreement);
  return next !== undefined && isInstallmentOverdue(agreement, next, today);
}

/** The guarantor delivers its proof after accepting, and may send another until it signs. */
export const canSubmitGuarantorProof = ({ role, status, progress }: Agreement): boolean =>
  role === 'guarantor' &&
  status === 'accepted' &&
  (progress.guarantor === 'accepted' || progress.guarantor === 'confirmed') &&
  // Who signed and took its proof back delivers it again.
  (!progress.signatures.includes('guarantor') || progress.guarantorProof === undefined);

/** Days a shared proposal waits for an answer. */
export const RESPONSE_DAYS = 30;

/**
 * A shared proposal keeps the instant it was sent until something happens to it. The last of its days is
 * answered in full.
 */
export const isExpired = ({ status, updatedAt }: Agreement, today: IsoDate): boolean =>
  status === 'sent' && daysBetween(businessDate(new Date(updatedAt)), today) > RESPONSE_DAYS;

/** Days to pay for the service, from the acceptance. */
export const PAYMENT_DAYS = 15;

/** Last day to pay, or null when there is nothing to pay or nobody knows when it was accepted. */
export function paymentDueOn(agreement: Agreement): IsoDate | null {
  const acceptance = agreement.events.findLast(({ type }) => type === 'accept');
  if (!acceptance || feeTotalCents(agreement) === 0) return null;
  return addDays(businessDate(new Date(acceptance.at)), PAYMENT_DAYS);
}

/** Days a payment that was started in time may still take to be confirmed, after the last day to pay. */
export const PROCESSING_DAYS = 3;

/** The last day the agreement waits for the money, or null when nothing is waited for. */
function lastPaymentDay(agreement: Agreement): IsoDate | null {
  if (agreement.status !== 'accepted' || isFeeSettled(agreement)) return null;
  const due = paymentDueOn(agreement);
  return due && agreement.progress.paymentPending ? addDays(due, PROCESSING_DAYS) : due;
}

export function isPaymentExpired(agreement: Agreement, today: IsoDate): boolean {
  const last = lastPaymentDay(agreement);
  return last !== null && today > last;
}

const closedBy = (agreement: Agreement, closingReason: 'expired' | 'unpaid', day: IsoDate): Agreement => ({
  ...agreement,
  status: 'cancelled',
  closingReason,
  updatedAt: startOfDay(day),
});

/**
 * Cancelled by time: computed from dates, so nothing has to run to close it. `updatedAt` becomes the moment it
 * closed, as in a record closed by the server.
 */
export const withExpiry = (agreement: Agreement, today: IsoDate): Agreement => {
  if (isExpired(agreement, today))
    return closedBy(
      agreement,
      'expired',
      addDays(businessDate(new Date(agreement.updatedAt)), RESPONSE_DAYS + 1),
    );
  const last = isPaymentExpired(agreement, today) ? lastPaymentDay(agreement) : null;
  return last ? closedBy(agreement, 'unpaid', addDays(last, 1)) : agreement;
};

/** A schedule that already started cannot be offered. The loan itself may be older than the agreement. */
export const isFirstPaymentPast = ({ terms }: Agreement['quote'], today: IsoDate): boolean =>
  terms.firstPaymentDate < today;

export const FIRST_PAYMENT_PAST = 'La fecha del primer pago ya pasó.';

/** The same conditions from today on, keeping the days between the loan and its first payment. */
export const datesFromToday = (terms: Agreement['quote']['terms'], today: IsoDate) => ({
  ...terms,
  startDate: today,
  firstPaymentDate: addDays(today, daysBetween(terms.startDate, terms.firstPaymentDate)),
});

/** The other side as this person knows it: who was invited must not read their own name. */
export const counterpartName = ({
  role,
  isInitiator,
  counterpartyName,
  initiatorName,
}: Pick<Agreement, 'role' | 'isInitiator' | 'counterpartyName' | 'initiatorName'>): string =>
  isInitiator || role === 'guarantor' ? counterpartyName : (initiatorName ?? 'quien inició el acuerdo');

/** What people see: late or expired as soon as a date passes, even if nobody marked it. */
export const currentStatus = (agreement: Agreement, today: IsoDate): AgreementStatus => {
  if (isExpired(agreement, today) || isPaymentExpired(agreement, today)) return 'cancelled';
  return isNextInstallmentOverdue(agreement, today) ? 'late' : agreement.status;
};

/** A trust agreement runs from the moment it is accepted, with its documents still pending. */
export const acceptsEvidence = (agreement: Agreement): boolean =>
  agreement.status === 'accepted' || (isRunning(agreement) && !isReinforced(agreement.safeguards));

/** Nobody answered from another account: who started it may act for the simulated other person. */
export const isSimulatedCounterparty = ({ isInitiator, responderName }: Agreement): boolean =>
  IS_DEMO && isInitiator && responderName === undefined;

/**
 * What belongs to one side of the loan. The demo lets who started stand in while nobody real answered; the
 * guarantor takes no part.
 */
const actsAs = (agreement: Agreement, role: CreatorRole): boolean =>
  canOperate(agreement) && (agreement.role === role || isSimulatedCounterparty(agreement));

/** The borrower delivers and confirms the money; the lender reviews and registers the payments. */
export const canSubmitDocuments = (agreement: Agreement): boolean =>
  acceptsEvidence(agreement) && actsAs(agreement, 'borrower');
/** Whether anything of a requirement is stored: a mark, a file or the contacts. */
export const holdsEvidence = (agreement: Agreement, id: SafeguardId): boolean =>
  isDelivered(agreement, id) ||
  Boolean(agreement.progress.files?.some(({ safeguard }) => safeguard === id)) ||
  (id === 'personalReferences' && agreement.progress.references !== undefined);
/** A signed contract or promissory note keeps what it was made with. */
export const keepsEvidence = (agreement: Agreement): boolean =>
  isOperational(agreement) && isReinforced(agreement.safeguards);
/** Who delivered can take it back from any other agreement, open or closed. */
export const canForgetEvidence = (agreement: Agreement): boolean =>
  !keepsEvidence(agreement) && actsAs(agreement, 'borrower');
export const canReviewDocuments = (agreement: Agreement): boolean =>
  acceptsEvidence(agreement) && actsAs(agreement, 'lender');
/**
 * A trust request runs as soon as it is accepted, so who asked for the loan confirms the money before any
 * installment is registered. Otherwise registering them all would leave no way to cancel.
 */
export const isAwaitingReceipt = (agreement: Agreement): boolean =>
  agreement.status === 'active' &&
  !isReinforced(agreement.safeguards) &&
  creatorRole(agreement) === 'borrower' &&
  agreement.progress.paidInstallments === 0 &&
  !agreement.events.some(({ type }) => type === 'confirmDisbursement');
export const canRegisterPayment = (agreement: Agreement): boolean =>
  isRunning(agreement) && !isAwaitingReceipt(agreement) && actsAs(agreement, 'lender');
export const canConfirmDisbursement = (agreement: Agreement): boolean =>
  (agreement.status === 'formalized' || isAwaitingReceipt(agreement)) && actsAs(agreement, 'borrower');

/** Answering belongs to who was invited. */
export const canAnswer = (agreement: Agreement): boolean =>
  agreement.status === 'sent' &&
  canOperate(agreement) &&
  (!agreement.isInitiator || isSimulatedCounterparty(agreement));

/** The installment to pay first among several agreements. */
export const upcomingInstallment = (agreements: readonly Agreement[], today: IsoDate) =>
  agreements
    .filter(isRunning)
    .flatMap((agreement) => {
      const installment = nextInstallment(agreement);
      return installment ? { ...installment, isOverdue: isNextInstallmentOverdue(agreement, today) } : [];
    })
    .sort((first, second) => first.date.localeCompare(second.date))
    .at(0);
