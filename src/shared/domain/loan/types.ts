import { z } from 'zod';
import { isIsoDate } from '@/shared/lib/dates';

export const PAYMENT_FREQUENCIES = ['weekly', 'every15Days', 'monthly', 'single', 'custom'] as const;
export type PaymentFrequency = (typeof PAYMENT_FREQUENCIES)[number];

const isoDate = z.string().refine(isIsoDate);
const cents = z.number().int().nonnegative();
const basisPoints = z.number().int().nonnegative();

const interestSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('fixed'), amountCents: cents }),
  /** The rate belongs to the payment period, and to the whole loan with a single payment. */
  z.object({ method: z.literal('simple'), periodRateBps: basisPoints }),
  z.object({ method: z.literal('compound'), periodRateBps: basisPoints }),
]);

const lateFeeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('daily'), amountCents: cents }),
  z.object({ kind: z.literal('monthlyRate'), rateBps: basisPoints }),
]);

export const loanTermsSchema = z.object({
  name: z.string().max(80),
  principalCents: cents,
  interest: interestSchema,
  lateFee: lateFeeSchema,
  frequency: z.enum(PAYMENT_FREQUENCIES),
  customDays: z.number().int(),
  installmentCount: z.number().int(),
  startDate: isoDate,
  firstPaymentDate: isoDate,
});

const installmentSchema = z.object({
  number: z.number().int().positive(),
  date: isoDate,
  paymentCents: cents,
  balanceCents: cents,
  /** Only rate-based methods split each payment. */
  split: z.object({ interestCents: cents, principalCents: cents }).nullable(),
});

export const loanQuoteSchema = z.object({
  terms: loanTermsSchema,
  installments: z.array(installmentSchema).min(1),
  regularPaymentCents: cents,
  interestCents: cents,
  totalCents: cents,
  /** Monthly equivalent. For fixed interest it is flat over the principal, never a CAT/APR. */
  monthlyRateBps: basisPoints,
});

export type LoanTerms = z.infer<typeof loanTermsSchema>;
export type LoanInterest = LoanTerms['interest'];
export type InterestMethod = LoanInterest['method'];
export type LateFee = LoanTerms['lateFee'];
export type Installment = z.infer<typeof installmentSchema>;
export type LoanQuote = z.infer<typeof loanQuoteSchema>;

export type LoanIssue =
  | 'principalOutOfRange'
  | 'interestOutOfRange'
  | 'lateFeeOutOfRange'
  | 'customDaysOutOfRange'
  | 'installmentCountOutOfRange'
  | 'datesOutOfRange'
  | 'firstPaymentNotAfterStart'
  | 'endOutOfRange'
  | 'paymentTooSmall'
  | 'loanNeverAmortizes';
