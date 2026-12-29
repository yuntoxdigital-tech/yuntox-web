import type { SigningParty } from '@/shared/domain/signing';
import { displayName, type LoanQuote } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { fail, ok, type Result } from '@/shared/lib/result';
import { type DocumentFile } from './documents';
import { DECLINE_REASONS, newInvitation, type DeclineReason } from './guarantor';
import { DOCUMENT_HANDLERS, type DocumentCommand } from './document-commands';
import { isForThisRole, namesPartyPhone } from './command-guards';
import { eventsOf } from './command-events';
import * as rules from './rules';
import { guarantorContactSchema, isReinforced, withRequired, type GuarantorContact } from './safeguards';
import type {
  Agreement,
  AgreementProgress,
  AgreementProtection,
  AgreementTerms,
  NewAgreement,
  PaymentMethod,
} from './types';

export const MAX_COMMENT_LENGTH = 300;

export type AgreementCommand =
  | ({ type: 'chooseSafeguards' } & AgreementProtection)
  /** After sharing, one command carries everything, so it makes one version. */
  | { type: 'changeTerms'; terms: AgreementTerms; protection?: AgreementProtection }
  | { type: 'send' }
  /** Who was invited gives its name, and the support it was asked for when it borrows. */
  | ({ type: 'accept'; name?: string } & Pick<AgreementProtection, 'guarantorContact' | 'pledge'>)
  | { type: 'requestAdjustments'; comment?: string; name?: string }
  | { type: 'decline'; name?: string }
  | { type: 'cancel' }
  | DocumentCommand
  /** A payment that is confirmed later, or that the provider says failed. */
  | { type: 'startPayment' }
  | { type: 'failPayment' }
  | { type: 'resendGuarantorInvite' }
  | { type: 'replaceGuarantor'; guarantorContact: GuarantorContact }
  /** What the guarantor answers: the version of the text that was on screen is recorded. */
  | { type: 'acceptGuarantee'; version: string }
  | { type: 'declineGuarantee'; reason?: DeclineReason }
  /** The proof of address, with the name and the email the guarantor confirmed. */
  | { type: 'submitGuarantorProof'; file: DocumentFile; name: string; email: string }
  /** The guarantor withdrew the consent to use what shows who it is. */
  | { type: 'withdrawGuarantorProof' }
  | { type: 'payFee'; method: Exclude<PaymentMethod, 'waived'> }
  | { type: 'sign'; party: SigningParty }
  /** The signing provider has a document to sign, or the one it had ended without everybody signing. */
  | { type: 'prepareDocuments'; document: string }
  | { type: 'voidDocuments' }
  | { type: 'formalize' }
  | { type: 'confirmData' }
  | { type: 'confirmDisbursement' }
  /** The number protects against registering the same installment twice. */
  | { type: 'registerPayment'; installmentNumber: number };

export type CommandType = AgreementCommand['type'];
export type ResponseCommand = Extract<
  AgreementCommand,
  { type: 'accept' | 'requestAdjustments' | 'decline' }
>;
type Changes = Partial<Agreement>;
type Handler<Type extends CommandType> = (
  agreement: Agreement,
  command: Extract<AgreementCommand, { type: Type }>,
  now: string,
) => Changes | null;

const EMPTY_PROGRESS: AgreementProgress = {
  submittedEvidence: [],
  verifiedEvidence: [],
  guarantor: 'pending',
  feePaidWith: null,
  signatures: [],
  paidInstallments: 0,
};

const when = (allowed: boolean, changes: () => Changes): Changes | null => (allowed ? changes() : null);

const withProgress = ({ progress }: Agreement, changes: Partial<AgreementProgress>): Changes => ({
  progress: { ...progress, ...changes },
});

/** The suggested name is saved, not only shown. */
export const withSuggestedName = (quote: LoanQuote): LoanQuote => ({
  ...quote,
  terms: { ...quote.terms, name: displayName(quote.terms) },
});

/** Marks what the choice requires and drops the data of safeguards that are no longer asked for. */
function protect(role: Agreement['role'], chosen: AgreementProtection): Changes | null {
  if (rules.isMissingSupport(role, chosen)) return null;
  const safeguards = withRequired(chosen.safeguards);
  const isDescribed = role === 'borrower';
  return {
    safeguards,
    guarantorContact: isDescribed && safeguards.includes('guarantor') ? chosen.guarantorContact : undefined,
    pledge: isDescribed && safeguards.includes('pledge') ? chosen.pledge : undefined,
  };
}

const answeredBy = (name = ''): Changes => (name.trim() ? { responderName: name.trim() } : {});

/** Who pays waits for the provider, on an agreement that is still waiting too. */
const isConfirming = (agreement: Agreement) =>
  rules.isOwner(agreement) && agreement.status === 'accepted' && !!agreement.progress.paymentPending;

const isInvited = (agreement: Agreement, today: string): boolean =>
  agreement.status === 'accepted' &&
  agreement.progress.guarantor === 'invited' &&
  !rules.isInvitationExpired(agreement, today);

/** Returns the resulting changes, or null when the transition is not allowed in the current state. */
const HANDLERS: { [Type in CommandType]: Handler<Type> } = {
  chooseSafeguards: (agreement, command) =>
    rules.canEditSafeguards(agreement) ? protect(agreement.role, command) : null,
  changeTerms: (agreement, { terms, protection }, now) => {
    if (!rules.canEditTerms(agreement) || rules.counterpartyNameError(terms.counterpartyName)) return null;
    const isPast = rules.isFirstPaymentPast(terms.quote, businessDate(new Date(now)));
    if (isPast && agreement.status !== 'draft') return null;
    const protectedBy = protection ? protect(agreement.role, protection) : {};
    if (!protectedBy) return null;
    const changes = {
      counterpartyName: terms.counterpartyName,
      quote: withSuggestedName(terms.quote),
      ...protectedBy,
    };
    if (agreement.status === 'draft') return changes;
    // The guarantor's phone and email of a replaced version are not kept.
    const { version, counterpartyName, quote, safeguards, pledge, revisions } = agreement;
    return {
      ...changes,
      status: 'sent',
      version: version + 1,
      adjustmentComment: undefined,
      revisions: [...revisions, { version, counterpartyName, quote, safeguards, pledge, replacedAt: now }],
    };
  },
  send: (agreement, _, now) =>
    when(
      rules.isOwner(agreement) &&
        agreement.status === 'draft' &&
        !rules.isFirstPaymentPast(agreement.quote, businessDate(new Date(now))),
      () => ({ status: 'sent' }),
    ),
  accept: (agreement, { name, guarantorContact = agreement.guarantorContact, pledge = agreement.pledge }) => {
    if (!rules.canAnswer(agreement)) return null;
    const describes = agreement.role === 'borrower' && !agreement.isInitiator;
    const support = describes
      ? protect(agreement.role, { safeguards: agreement.safeguards, guarantorContact, pledge })
      : {};
    if (!support) return null;
    return {
      ...support,
      ...answeredBy(name),
      status: isReinforced(agreement.safeguards) ? 'accepted' : 'active',
      adjustmentComment: undefined,
    };
  },
  requestAdjustments: (agreement, { comment = '', name }) => {
    const text = comment.trim();
    return when(rules.canAnswer(agreement) && text.length <= MAX_COMMENT_LENGTH, () => ({
      ...answeredBy(name),
      status: 'adjustmentsRequested',
      adjustmentComment: text || undefined,
    }));
  },
  decline: (agreement, { name }) =>
    when(rules.canAnswer(agreement), () => ({ ...answeredBy(name), status: 'declined' })),
  cancel: (agreement) => when(rules.canCancel(agreement), () => ({ status: 'cancelled' })),
  ...DOCUMENT_HANDLERS,
  resendGuarantorInvite: (agreement, _, now) => {
    const today = businessDate(new Date(now));
    if (!rules.canManageGuarantor(agreement) || !rules.canInviteAgain(agreement)) return null;
    // The same link while it lasts. Agreements saved before the invitation had one get it here.
    return agreement.progress.invitation && !rules.isInvitationExpired(agreement, today)
      ? {}
      : withProgress(agreement, { guarantor: 'invited', invitation: newInvitation(today) });
  },
  replaceGuarantor: (agreement, { guarantorContact }, now) => {
    const today = businessDate(new Date(now));
    const contact = guarantorContactSchema.safeParse(guarantorContact);
    const isAnother = contact.data?.whatsapp !== agreement.guarantorContact?.whatsapp;
    if (!rules.canManageGuarantor(agreement) || !rules.isGuarantorGone(agreement, today)) return null;
    if (!contact.success || !isAnother) return null;
    return {
      guarantorContact: contact.data,
      ...withProgress(agreement, {
        guarantor: 'invited',
        invitation: newInvitation(today),
        guarantorResponse: undefined,
        guarantorProof: undefined,
      }),
    };
  },
  acceptGuarantee: (agreement, { version }, now) =>
    when(isInvited(agreement, businessDate(new Date(now))), () =>
      withProgress(agreement, { guarantor: 'accepted', guarantorResponse: { at: now, version } }),
    ),
  declineGuarantee: (agreement, { reason }, now) =>
    when(
      isInvited(agreement, businessDate(new Date(now))) ||
        (agreement.status === 'accepted' && agreement.progress.guarantor === 'accepted'),
      () =>
        reason && !Object.hasOwn(DECLINE_REASONS, reason)
          ? {}
          : withProgress(agreement, { guarantor: 'declined', guarantorResponse: { at: now, reason } }),
    ),
  withdrawGuarantorProof: (agreement) =>
    when(agreement.progress.guarantorProof !== undefined && !rules.keepsEvidence(agreement), () =>
      withProgress(agreement, {
        guarantorProof: undefined,
        ...(agreement.status === 'accepted' ? { guarantor: 'accepted' as const } : {}),
      }),
    ),
  submitGuarantorProof: (agreement, { file, name, email }) => {
    const { guarantor, signatures } = agreement.progress;
    const isDue = guarantor === 'accepted' || guarantor === 'confirmed';
    const contact = guarantorContactSchema.safeParse({ ...agreement.guarantorContact, name, email });
    // Who already signed delivers again only what it took back.
    const isDelivered = signatures.includes('guarantor') && agreement.progress.guarantorProof !== undefined;
    if (agreement.status !== 'accepted' || !isDue || isDelivered || !contact.success) return null;
    return {
      guarantorContact: contact.data,
      ...withProgress(agreement, { guarantor: 'confirmed', guarantorProof: file }),
    };
  },
  startPayment: (agreement) =>
    when(rules.canPayFee(agreement), () => withProgress(agreement, { paymentPending: true })),
  failPayment: (agreement) =>
    when(isConfirming(agreement), () => withProgress(agreement, { paymentPending: false })),
  payFee: (agreement, { method }, now) =>
    when(rules.canPayFee(agreement) || isConfirming(agreement), () => {
      // Both accepted and the service is paid: that is when the guarantor is invited.
      const invites = rules.needsGuarantor(agreement) && agreement.guarantorContact !== undefined;
      return withProgress(agreement, {
        feePaidWith: method,
        paymentPending: false,
        ...(invites
          ? { guarantor: 'invited' as const, invitation: newInvitation(businessDate(new Date(now))) }
          : {}),
      });
    }),
  sign: (agreement, { party }) =>
    when(rules.canSign(agreement, party), () =>
      withProgress(agreement, { signatures: [...agreement.progress.signatures, party] }),
    ),
  prepareDocuments: (agreement, { document }) =>
    when(rules.canPrepareDocuments(agreement) && agreement.progress.document !== document, () =>
      withProgress(agreement, { document, signatures: [] }),
    ),
  voidDocuments: (agreement) =>
    when(agreement.status === 'accepted' && rules.isDocumentPrepared(agreement), () =>
      withProgress(agreement, { document: undefined, signatures: [] }),
    ),
  formalize: (agreement) => when(rules.canFormalize(agreement), () => ({ status: 'formalized' })),
  // The borrower confirms its data before the documents, and it is recorded.
  confirmData: (agreement) =>
    when(
      rules.canSubmitDocuments(agreement) && !agreement.events.some(({ type }) => type === 'confirmData'),
      () => ({}),
    ),
  confirmDisbursement: (agreement) =>
    when(rules.canConfirmDisbursement(agreement), () => ({ status: 'active' })),
  registerPayment: (agreement, { installmentNumber }) =>
    when(
      rules.canRegisterPayment(agreement) && rules.nextInstallment(agreement)?.number === installmentNumber,
      () => ({
        ...withProgress(agreement, { paidInstallments: installmentNumber }),
        status: installmentNumber === agreement.quote.installments.length ? 'settled' : 'active',
      }),
    ),
};

export interface CommandContext {
  partyPhones?: readonly string[];
  stored?: Agreement;
}

/** Single entry point for every change. Demo only: in production the backend owns these transitions. */
export function applyCommand(
  agreement: Agreement,
  command: AgreementCommand,
  now: string,
  /** The phones of the parties, where they are known. */
  /** `stored` is the saved agreement, when `agreement` is a view that hides part of it. */
  { partyPhones = [], stored = agreement }: CommandContext = {},
): Result<Agreement, 'commandNotAllowed' | 'partyPhone'> {
  if (namesPartyPhone(command, stored, partyPhones)) return fail('partyPhone');
  // TypeScript cannot correlate the handler with its own command across a union.
  const handler = HANDLERS[command.type] as Handler<CommandType>;
  const current = rules.withExpiry(agreement, businessDate(new Date(now)));
  const changes = isForThisRole(current, command) ? handler(current, command, now) : null;
  if (!changes) return fail('commandNotAllowed');

  const next = { ...agreement, ...changes, updatedAt: now };
  const events = [...agreement.events, ...eventsOf(command, current, next, now)];
  return ok({ ...next, events });
}

export function createDraft(folio: string, input: NewAgreement, now: string): Agreement {
  return {
    folio,
    ...input,
    quote: withSuggestedName(input.quote),
    status: 'draft',
    version: 1,
    createdAt: now,
    updatedAt: now,
    progress: EMPTY_PROGRESS,
    revisions: [],
    events: [],
    isExample: false,
    isInitiator: true,
  };
}
