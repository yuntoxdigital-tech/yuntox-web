import { SIGNING_PARTIES, type SigningParty } from '@/shared/domain/signing';
import { businessDate, formatDate, type IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { creatorRole } from './noun';
import { participants } from './party-names';
import * as rules from './rules';
import { isReinforced } from './safeguards';
import { stageView, type Situation, type StageView } from './stage-table';
import type { Agreement, CreatorRole } from './types';

export * from './stage-table';

/** What only one side of the loan does, whoever started the agreement. */
const ROLE_OF_EVENT: Readonly<Partial<Record<string, CreatorRole>>> = {
  submitEvidence: 'borrower',
  withdrawEvidence: 'borrower',
  documentsComplete: 'borrower',
  confirmData: 'borrower',
  confirmDisbursement: 'borrower',
  verifyEvidence: 'lender',
  rejectEvidence: 'lender',
  registerPayment: 'lender',
  resendGuarantorInvite: 'borrower',
  replaceGuarantor: 'borrower',
};
const ANSWERS: readonly string[] = ['accept', 'requestAdjustments', 'decline'];

export const roleOfEvent = (type: string): CreatorRole | undefined => ROLE_OF_EVENT[type];

/**
 * Whose action an event is, from what was done: also when the demo stands in for that person. Everything that
 * belongs to neither side is done by who started the agreement.
 */
export function actorOf(
  viewer: Pick<Agreement, 'role' | 'isInitiator'>,
  type: string,
  subject?: string,
): SigningParty {
  if (type === 'sign') return SIGNING_PARTIES.find((party) => party === subject) ?? 'creator';
  if (
    ['acceptGuarantee', 'declineGuarantee', 'submitGuarantorProof', 'withdrawGuarantorProof'].includes(type)
  )
    return 'guarantor';
  if (ANSWERS.includes(type)) return 'counterparty';
  const role = roleOfEvent(type);
  return !role || role === creatorRole(viewer) ? 'creator' : 'counterparty';
}

/** What the guarantor still owes. */
function guarantorSituation(agreement: Agreement, today: IsoDate): Situation {
  if (rules.isGuarantorGone(agreement, today)) return 'guarantorMissing';
  return agreement.progress.guarantor === 'accepted' ? 'guarantorData' : 'guarantor';
}

function acceptedSituation(agreement: Agreement, today: IsoDate): Situation {
  // The guarantor has its own tasks, whatever the parties still owe.
  if (agreement.role === 'guarantor' && !rules.isGuarantorReady(agreement))
    return guarantorSituation(agreement, today);
  // Either order: who pays reads about the payment first, the other person about the documents.
  const isUnpaid = !rules.isFeeSettled(agreement);
  if (isUnpaid && agreement.isInitiator) return agreement.progress.paymentPending ? 'confirming' : 'payment';
  if (!rules.isDocumentsComplete(agreement)) return 'documents';
  if (isUnpaid) return 'payment';
  if (!rules.isGuarantorReady(agreement)) return guarantorSituation(agreement, today);
  return signingSituation(agreement);
}

function signingSituation(agreement: Agreement): Situation {
  const { signatures } = agreement.progress;
  const pending = rules.requiredSignatures(agreement).filter((party) => !signatures.includes(party));
  if (pending.length === 0) return 'formalize';
  if (!rules.isDocumentPrepared(agreement)) return 'preparing';
  if (pending.includes(rules.ownPartyOf(agreement))) return 'yourSignature';
  return pending.every((party) => party === 'guarantor') ? 'guarantorSignature' : 'theirSignature';
}

export function situationOf(agreement: Agreement, today: IsoDate): Situation {
  if (rules.isExpired(agreement, today)) return 'expired';
  if (rules.isFormalizationExpired(agreement, today)) return 'unpaid';
  const status = rules.currentStatus(agreement, today);
  if (status === 'accepted') return acceptedSituation(agreement, today);
  if (status === 'adjustmentsRequested') return 'adjustments';
  if (status === 'cancelled') return agreement.closingReason ?? status;
  return status;
}

/** The day it was closed: of the last change, or the one it ran out of time. */
const closedOn = (agreement: Agreement, today: IsoDate): IsoDate =>
  businessDate(new Date(rules.withExpiry(agreement, today).updatedAt));

/** Who still has to sign, by name. */
function missingSigners(agreement: Agreement): string {
  const pending = rules
    .requiredSignatures(agreement)
    .filter((party) => !agreement.progress.signatures.includes(party));
  const names = participants(agreement)
    .filter(({ party }) => pending.includes(party))
    .map(({ name, isOwn }) => (isOwn ? 'tú' : name));
  if (names.length === 0) return '';
  const list = new Intl.ListFormat('es-MX').format(names);
  return `${names.length === 1 ? 'Falta' : 'Faltan'}: ${list}`;
}

/** The row of the table that applies to a saved agreement, with its dates and amounts. */
export function viewOf(agreement: Agreement, today: IsoDate): StageView {
  const next = rules.nextInstallment(agreement);
  const total = agreement.quote.installments.length;
  return stageView(situationOf(agreement, today), agreement, {
    date: formatDate(closedOn(agreement, today)),
    isMarkedOnly: !rules.isNextInstallmentOverdue(agreement, today),
    isExpiredInvitation: rules.isInvitationExpired(agreement, today),
    missing: missingSigners(agreement),
    ...(next
      ? {
          installment: `la cuota ${next.number} de ${total}: ${formatMoney(next.paymentCents)}, el ${formatDate(next.date)}`,
        }
      : {}),
  });
}

export type AgreementResult = 'accepted' | 'adjustments' | 'declined' | 'cancelled' | 'expired' | 'unpaid';

const ENDED: readonly Situation[] = ['adjustments', 'declined', 'cancelled'];

/**
 * The outcome shown to who started it, or null while there is none to tell. Running out of time to complete the
 * formalization is told to both parties.
 */
export function resultOf(agreement: Agreement, today: IsoDate): AgreementResult | null {
  if (!rules.canOperate(agreement)) return null;
  const situation = situationOf(agreement, today);
  if (situation === 'unpaid') return situation;
  if (!rules.isOwner(agreement)) return null;
  const { status, safeguards, progress } = agreement;
  if (situation === 'expired' || ENDED.includes(situation)) return situation as AgreementResult;
  const isJustActive = status === 'active' && !isReinforced(safeguards) && progress.paidInstallments === 0;
  return status === 'accepted' || isJustActive ? 'accepted' : null;
}
