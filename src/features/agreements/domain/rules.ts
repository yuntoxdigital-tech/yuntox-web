import type { SigningParty } from '@/shared/domain/signing';
import type { Installment } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { formalizationFee } from './formalization-fee';
import { isReinforced, ofKind, SAFEGUARDS, type SafeguardId } from './safeguards';
import type { Agreement, AgreementStatus, CreatorRole } from './types';

const OPERATIONAL_STATUSES: readonly AgreementStatus[] = ['formalized', 'active', 'late', 'settled'];

export const isOperational = ({ status }: Agreement): boolean => OPERATIONAL_STATUSES.includes(status);
export const isRunning = ({ status }: Agreement): boolean => status === 'active' || status === 'late';
export const isClosed = ({ status }: Agreement): boolean => status === 'declined' || status === 'cancelled';

export const requiredEvidence = ({ safeguards }: Agreement): SafeguardId[] => ofKind(safeguards, 'evidence');
export const signableDocuments = ({ safeguards }: Agreement): SafeguardId[] => ofKind(safeguards, 'document');
export const needsGuarantor = ({ safeguards }: Agreement): boolean => safeguards.includes('guarantor');

export const feeTotalCents = ({ safeguards, quote }: Agreement): number =>
  isReinforced(safeguards) ? formalizationFee(quote.terms.principalCents).totalCents : 0;

export function requiredSignatures(agreement: Agreement): SigningParty[] {
  if (!isReinforced(agreement.safeguards)) return [];
  return needsGuarantor(agreement) ? ['creator', 'counterparty', 'guarantor'] : ['creator', 'counterparty'];
}

export const isEvidenceVerified = (agreement: Agreement): boolean =>
  requiredEvidence(agreement).every((id) => agreement.progress.verifiedEvidence.includes(id));

export const isGuarantorReady = (agreement: Agreement): boolean =>
  !needsGuarantor(agreement) || agreement.progress.guarantor === 'confirmed';

export function isSafeguardReady(agreement: Agreement, id: SafeguardId): boolean {
  switch (SAFEGUARDS[id].kind) {
    case 'evidence':
      return agreement.progress.verifiedEvidence.includes(id);
    case 'document':
      return isOperational(agreement);
    case 'guarantor':
      return agreement.progress.guarantor === 'confirmed';
  }
}

export const isFeeSettled = (agreement: Agreement): boolean =>
  feeTotalCents(agreement) === 0 || agreement.progress.feePaidWith !== null;

export const isFullySigned = (agreement: Agreement): boolean =>
  requiredSignatures(agreement).every((party) => agreement.progress.signatures.includes(party));

/** The side of whoever creates an agreement. Anything unknown is the default, to lend. */
export const toCreatorRole = (role: unknown): CreatorRole => (role === 'borrower' ? 'borrower' : 'lender');

/** The guarantor can read the agreement, not change it. */
export const canOperate = ({ role }: Agreement): boolean => role !== 'guarantor';

export const canEditTerms = (agreement: Agreement): boolean =>
  canOperate(agreement) && (agreement.status === 'draft' || agreement.status === 'adjustmentsRequested');
export const canEditSafeguards = (agreement: Agreement): boolean =>
  canOperate(agreement) && agreement.status === 'draft';
export const canPayFee = (agreement: Agreement): boolean =>
  agreement.status === 'accepted' && isEvidenceVerified(agreement) && !isFeeSettled(agreement);
/** The guarantor is invited once the service is paid. */
export const canInviteGuarantor = (agreement: Agreement): boolean =>
  agreement.status === 'accepted' &&
  needsGuarantor(agreement) &&
  isFeeSettled(agreement) &&
  agreement.progress.guarantor === 'pending';
export const canSign = (agreement: Agreement, party: SigningParty): boolean =>
  agreement.status === 'accepted' &&
  isEvidenceVerified(agreement) &&
  isGuarantorReady(agreement) &&
  isFeeSettled(agreement) &&
  requiredSignatures(agreement).includes(party) &&
  !agreement.progress.signatures.includes(party);
export const canFormalize = (agreement: Agreement): boolean =>
  canOperate(agreement) &&
  agreement.status === 'accepted' &&
  isEvidenceVerified(agreement) &&
  isGuarantorReady(agreement) &&
  isFeeSettled(agreement) &&
  isFullySigned(agreement);

/** Cancelling is possible until the service fee is paid. */
export function canCancel(agreement: Agreement): boolean {
  if (!canOperate(agreement) || agreement.progress.feePaidWith !== null) return false;
  return ['draft', 'sent', 'adjustmentsRequested', 'accepted'].includes(agreement.status);
}

export const nextInstallment = ({ quote, progress }: Agreement) =>
  quote.installments[progress.paidInstallments];

/** People can also mark the next installment as late before its date. */
export function isInstallmentOverdue(
  agreement: Agreement,
  { number, date }: Pick<Installment, 'number' | 'date'>,
  today: IsoDate,
): boolean {
  const { paidInstallments } = agreement.progress;
  if (!isRunning(agreement) || number <= paidInstallments) return false;
  return date < today || (agreement.status === 'late' && number === paidInstallments + 1);
}

export function isNextInstallmentOverdue(agreement: Agreement, today: IsoDate): boolean {
  const next = nextInstallment(agreement);
  return next !== undefined && isInstallmentOverdue(agreement, next, today);
}

/** What people see: a running agreement is late as soon as a date passes, even if nobody marked it. */
export const currentStatus = (agreement: Agreement, today: IsoDate): AgreementStatus =>
  isNextInstallmentOverdue(agreement, today) ? 'late' : agreement.status;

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
