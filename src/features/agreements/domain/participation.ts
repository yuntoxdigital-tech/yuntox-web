import { isSimulatedCounterparty } from './rules';
import type { Agreement } from './types';

/**
 * Before accepting, who was invited gets only the name of the guarantor that who asks described: the phone and
 * the email are not sent at all.
 */
const guarantorAsRead = ({ guarantorContact, role, events }: Agreement) =>
  guarantorContact && role === 'borrower' && !events.some(({ type }) => type === 'accept')
    ? { guarantorContact: { name: guarantorContact.name, whatsapp: '', email: '' } }
    : {};

/**
 * What one of the two parties receives: never the proof of the guarantor, and the invitation link only for who
 * borrows (in the demo, also for who stands in for that person).
 */
export const asParty = (agreement: Agreement): Agreement => {
  const progress = { ...agreement.progress };
  delete progress.guarantorProof;
  if (agreement.role !== 'borrower' && !isSimulatedCounterparty(agreement)) delete progress.invitation;
  return { ...agreement, progress };
};

/** What the guarantor follows: nothing about documents, payments of the service or the other versions. */
const GUARANTOR_EVENTS: readonly string[] = [
  'send',
  'changeTerms',
  'accept',
  'cancel',
  'inviteGuarantor',
  'resendGuarantorInvite',
  'acceptGuarantee',
  'declineGuarantee',
  'submitGuarantorProof',
  'withdrawGuarantorProof',
  'prepareDocuments',
  'voidDocuments',
  'expireSigning',
  'sign',
  'formalize',
  'confirmDisbursement',
  'registerPayment',
];

/** The same agreement as its guarantor reads it: who takes part and the conditions it backs. */
export function asGuarantor(agreement: Agreement): Agreement {
  const creator = agreement.initiatorName ?? 'Quien inició el acuerdo';
  const other = agreement.responderName ?? agreement.counterpartyName;
  const [lender, borrower] = agreement.role === 'lender' ? [creator, other] : [other, creator];
  const progress = { ...agreement.progress };
  // Which requirement is delivered is kept, so the stage is the same; what was delivered is not.
  delete progress.files;
  delete progress.rejections;
  delete progress.references;
  delete progress.paymentPending;
  return {
    ...agreement,
    role: 'guarantor',
    isInitiator: false,
    counterpartyName: borrower,
    lenderName: lender,
    initiatorName: creator,
    responderName: undefined,
    responderPhoneEnding: undefined,
    pledge: undefined,
    adjustmentComment: undefined,
    revisions: [],
    progress: { ...progress, feePaidWith: progress.feePaidWith === null ? null : 'card' },
    events: agreement.events.filter(({ type }) => GUARANTOR_EVENTS.includes(type)),
  };
}

/** Only what the guarantor can change goes back to the record. */
export function mergeGuarantor(record: Agreement, view: Agreement): Agreement {
  const { guarantor, signatures, document, guarantorResponse, guarantorProof } = view.progress;
  return {
    ...record,
    status: view.status,
    updatedAt: view.updatedAt,
    guarantorContact: view.guarantorContact,
    progress: { ...record.progress, guarantor, signatures, document, guarantorResponse, guarantorProof },
    events: [...record.events, ...view.events.slice(asGuarantor(record).events.length)],
  };
}

/** The same agreement as the person who was invited reads it. */
export const asCounterparty = (agreement: Agreement): Agreement =>
  asParty({
    ...agreement,
    ...guarantorAsRead(agreement),
    responderPhoneEnding: undefined,
    role: agreement.role === 'lender' ? 'borrower' : 'lender',
    isInitiator: false,
  });

/** What the other party did, back on the record of who started it. */
export const fromCounterparty = (record: Agreement, view: Agreement): Agreement => ({
  ...view,
  // Written by who asks: when that is who started, the answer cannot change it.
  ...(record.role === 'borrower' ? { guarantorContact: record.guarantorContact } : {}),
  role: record.role,
  isInitiator: record.isInitiator,
  responderPhoneEnding: record.responderPhoneEnding,
});
