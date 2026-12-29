import { z } from 'zod';
import { loanQuoteSchema } from '@/shared/domain/loan';
import { SIGNING_PARTIES } from '@/shared/domain/signing';
import { documentFileSchema, referenceSchema } from './documents';
import { orAbsent } from './or-absent';
import { pledgeSchema, SAFEGUARD_IDS, whatsappSchema } from './safeguards';

export const AGREEMENT_ROLES = ['lender', 'borrower', 'guarantor'] as const;
export const AGREEMENT_STATUSES = [
  'draft',
  'sent',
  'adjustmentsRequested',
  'accepted',
  'formalized',
  'active',
  'late',
  'settled',
  'declined',
  'cancelled',
] as const;
/** `waived`: nothing was charged, because no payment provider is connected yet. */
const PAYMENT_METHODS = ['waived', 'card', 'spei', 'oxxo'] as const;

const status = z.enum(AGREEMENT_STATUSES);
const safeguard = z.enum(SAFEGUARD_IDS);
const count = z.number().int().nonnegative();
const timestamp = z.iso.datetime({ offset: true });

const progressSchema = z.object({
  submittedEvidence: z.array(safeguard),
  verifiedEvidence: z.array(safeguard),
  /** `accepted`: took the responsibility and still has to deliver; `confirmed`: ready to sign. */
  guarantor: z.enum(['pending', 'invited', 'accepted', 'confirmed', 'declined']),
  /** Its date for who borrows. The link only for the guarantor; in the demo, also for who shares it. */
  invitation: orAbsent(z.object({ token: orAbsent(z.string()), sentOn: z.iso.date() })),
  guarantorResponse: orAbsent(
    z.object({ at: timestamp, version: orAbsent(z.string()), reason: orAbsent(z.string()) }),
  ),
  /** The parties never receive it. */
  guarantorProof: orAbsent(documentFileSchema),
  feePaidWith: z.enum(PAYMENT_METHODS).nullable(),
  signatures: z.array(z.enum(SIGNING_PARTIES)),
  /** The document prepared for signing. The signatures belong to it and end with it. */
  document: orAbsent(z.string()),
  paidInstallments: count,
  files: orAbsent(z.array(documentFileSchema.extend({ safeguard }))),
  rejections: orAbsent(z.array(z.object({ safeguard, reason: z.string() }))),
  references: orAbsent(z.array(referenceSchema)),
  /** A payment was started and its confirmation has not arrived, as with a transfer. */
  paymentPending: orAbsent(z.boolean()),
});

const eventSchema = z.object({
  type: z.string(),
  at: timestamp,
  subject: orAbsent(z.string()),
  /** When a signature was made, if the signing provider said it. */
  signedAt: orAbsent(timestamp),
  /** The state before and after the change and the version it left. Older records have none. */
  from: orAbsent(z.enum(AGREEMENT_STATUSES)).catch(undefined),
  to: orAbsent(z.enum(AGREEMENT_STATUSES)).catch(undefined),
  version: orAbsent(z.number().int().positive()),
  /** Why a document was rejected: each rejection keeps its own. */
  reason: orAbsent(z.string()),
  /** Who did it, when the API says. */
  actor: orAbsent(z.enum([...SIGNING_PARTIES, 'system'])).catch(undefined),
});

/** Why it was closed, when the status alone does not say it. */
const CLOSING_REASONS = ['declined', 'cancelled', 'expired', 'unpaid'] as const;

/**
 * As saved. What can be typed is checked when it is typed, so older records stay readable. A phone is the
 * exception: it is received as the ten digits of the country, however it was written.
 * Who was invited does not get the phone or the email before accepting.
 */
const contactSchema = z.object({
  name: z.string(),
  whatsapp: z.literal('').or(whatsappSchema).default(''),
  email: z.string().default(''),
});

const revisionSchema = z.object({
  version: count,
  counterpartyName: z.string(),
  quote: loanQuoteSchema,
  replacedAt: timestamp,
  safeguards: orAbsent(z.array(safeguard)),
  pledge: orAbsent(pledgeSchema),
});

export const agreementSchema = z.object({
  folio: z.string(),
  role: z.enum(AGREEMENT_ROLES),
  counterpartyName: z.string(),
  quote: loanQuoteSchema,
  safeguards: z.array(safeguard),
  status,
  version: count,
  createdAt: timestamp,
  updatedAt: timestamp,
  progress: progressSchema,
  revisions: z.array(revisionSchema),
  events: z.array(eventSchema),
  /** Whether the person looking started it. Required: assuming it would give the owner's rights away. */
  isInitiator: z.boolean(),
  /** Written by who asks for the loan. */
  guarantorContact: orAbsent(contactSchema),
  pledge: orAbsent(pledgeSchema),
  adjustmentComment: orAbsent(z.string()),
  closingReason: orAbsent(z.enum(CLOSING_REASONS)).catch(undefined),
  /** Name of who started it, for who was invited. Optional: the API may not give it. */
  initiatorName: orAbsent(z.string()),
  /** Only for the guarantor, who otherwise could not tell which of the two parties lends. */
  lenderName: orAbsent(z.string()),
  /** Name of who answered it, as given from their own account. */
  responderName: orAbsent(z.string()),
  /** Last digits of the phone of who answered, only for who started: the link may have reached somebody else. */
  responderPhoneEnding: orAbsent(z.string().regex(/^\d{4}$/)),
  /** Only the demo has examples. */
  isExample: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
});

export type Agreement = z.infer<typeof agreementSchema>;
export type AgreementProgress = Agreement['progress'];
export type AgreementEvent = z.infer<typeof eventSchema>;
export type AgreementRole = Agreement['role'];
export type CreatorRole = Exclude<AgreementRole, 'guarantor'>;
export type AgreementStatus = Agreement['status'];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type NewAgreement = Pick<Agreement, 'counterpartyName' | 'quote' | 'safeguards'> & {
  role: CreatorRole;
};
/** What the person was looking at: a draft keeps its version while it is edited, so the date is needed too. */
export type AgreementSnapshot = Pick<Agreement, 'folio' | 'version' | 'updatedAt'>;
export type AgreementTerms = Pick<Agreement, 'counterpartyName' | 'quote'>;
export type AgreementProtection = Pick<Agreement, 'safeguards' | 'guarantorContact' | 'pledge'>;
