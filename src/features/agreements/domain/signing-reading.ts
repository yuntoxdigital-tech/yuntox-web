import {
  isDocumentsComplete,
  isFeeSettled,
  isFullySigned,
  isGuarantorReady,
  isOperational,
  ownPartyOf,
  requiredSignatures,
  signableDocuments,
} from './rules';
import type { SafeguardId } from './safeguards';
import type { Agreement } from './types';

/** One reading: of this person, this document and this version of the conditions. */
export const readingMark = (agreement: Agreement, id: SafeguardId): string =>
  `${agreement.folio}:${ownPartyOf(agreement)}:${id}:${agreement.version}`;

/** Signing opens once every document was read and, for the guarantor, its box is marked. */
export const isReadyToSign = (agreement: Agreement, marks: readonly string[], isAccepted: boolean): boolean =>
  signableDocuments(agreement).every((id) => marks.includes(readingMark(agreement, id))) &&
  (agreement.role !== 'guarantor' || isAccepted);

/** What still keeps the documents from being signed, in words. Empty when nothing is missing. */
export const signingWaitingOn = (agreement: Agreement): string[] => [
  ...(isDocumentsComplete(agreement) ? [] : ['los documentos del prestatario']),
  ...(isFeeSettled(agreement) ? [] : ['el pago del servicio']),
  ...(isGuarantorReady(agreement) ? [] : ['que el aval acepte y entregue sus datos']),
];

/** Something was signed and the agreement moved on: it stays readable in every later state. */
export const hasSignedDocument = (agreement: Agreement): boolean =>
  signableDocuments(agreement).length > 0 &&
  requiredSignatures(agreement).length > 0 &&
  isFullySigned(agreement) &&
  (isOperational(agreement) || agreement.status === 'cancelled');
