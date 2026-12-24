import { z } from 'zod';
import { loanQuoteSchema } from '@/shared/domain/loan';
import { SIGNING_PARTIES } from '@/shared/domain/signing';
import { SAFEGUARD_IDS } from './safeguards';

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
  guarantor: z.enum(['pending', 'invited', 'confirmed']),
  feePaidWith: z.enum(PAYMENT_METHODS).nullable(),
  signatures: z.array(z.enum(SIGNING_PARTIES)),
  paidInstallments: count,
});

const eventSchema = z.object({ type: z.string(), at: timestamp, subject: z.string().optional() });

const revisionSchema = z.object({
  version: count,
  counterpartyName: z.string(),
  quote: loanQuoteSchema,
  replacedAt: timestamp,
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
  /** Only the demo has examples. */
  isExample: z.boolean().default(false),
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
