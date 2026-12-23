import { formalizationFee } from './formalization-fee';
import { isReinforced, ofKind, type SafeguardId } from './safeguards';
import type { Agreement, AgreementStatus, SigningParty } from './types';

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

export const areRequirementsMet = (agreement: Agreement): boolean =>
  requiredEvidence(agreement).every((id) => agreement.progress.verifiedEvidence.includes(id)) &&
  (!needsGuarantor(agreement) || agreement.progress.guarantor === 'confirmed');

export const isFeeSettled = (agreement: Agreement): boolean =>
  feeTotalCents(agreement) === 0 || agreement.progress.feePaidWith !== null;

export const isFullySigned = (agreement: Agreement): boolean =>
  requiredSignatures(agreement).every((party) => agreement.progress.signatures.includes(party));

const isOwner = ({ role }: Agreement): boolean => role !== 'guarantor';

export const canOperate = isOwner;
export const canEditTerms = (agreement: Agreement): boolean =>
  isOwner(agreement) && (agreement.status === 'draft' || agreement.status === 'adjustmentsRequested');
export const canEditSafeguards = (agreement: Agreement): boolean =>
  isOwner(agreement) && agreement.status === 'draft';
export const canPayFee = (agreement: Agreement): boolean =>
  agreement.status === 'accepted' && areRequirementsMet(agreement) && !isFeeSettled(agreement);
export const canSign = (agreement: Agreement, party: SigningParty): boolean =>
  agreement.status === 'accepted' &&
  areRequirementsMet(agreement) &&
  isFeeSettled(agreement) &&
  requiredSignatures(agreement).includes(party) &&
  !agreement.progress.signatures.includes(party);
export const canFormalize = (agreement: Agreement): boolean =>
  isOwner(agreement) &&
  agreement.status === 'accepted' &&
  areRequirementsMet(agreement) &&
  isFeeSettled(agreement) &&
  isFullySigned(agreement);

/** Cancelling is possible until the service fee is paid. */
export function canCancel(agreement: Agreement): boolean {
  if (!isOwner(agreement) || agreement.progress.feePaidWith !== null) return false;
  return ['draft', 'sent', 'adjustmentsRequested', 'accepted'].includes(agreement.status);
}

export const nextInstallment = ({ quote, progress }: Agreement) =>
  quote.installments[progress.paidInstallments];

export function matchesSearch(agreement: Agreement, search: string): boolean {
  const query = search.trim().toLocaleLowerCase('es-MX');
  const haystack = [agreement.quote.terms.name, agreement.counterpartyName, agreement.folio];
  return haystack.some((text) => text.toLocaleLowerCase('es-MX').includes(query));
}
