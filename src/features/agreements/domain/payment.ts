import type { IsoDate } from '@/shared/lib/dates';
import type { FormalizationFee } from './formalization-fee';
import { feeTotalCents, withExpiry } from './rules';
import type { Agreement } from './types';

export const PAYMENT_STATES = ['pending', 'processing', 'paid', 'expired', 'cancelled', 'invalid'] as const;
export type PaymentState = (typeof PAYMENT_STATES)[number];

export function paymentStateOf(agreement: Agreement | undefined, today: IsoDate): PaymentState {
  if (!agreement || feeTotalCents(agreement) === 0) return 'invalid';
  const current = withExpiry(agreement, today);
  // The same closing also ends a signing that was not completed, with the service already paid.
  if (current.closingReason === 'unpaid' && current.progress.feePaidWith === null) return 'expired';
  if (current.status === 'cancelled' || current.status === 'declined') return 'cancelled';
  if (current.progress.feePaidWith !== null) return 'paid';
  if (current.progress.paymentPending) return 'processing';
  return current.status === 'accepted' ? 'pending' : 'invalid';
}

/** All that the page of a payment link may know: nothing about either person. */
export interface PaymentView {
  state: PaymentState;
  folio?: string;
  fee?: FormalizationFee;
  dueOn?: IsoDate;
}

/** What who pays is given from the agreement. */
export interface PaymentLink {
  token: string;
  /** When the email may be sent again. */
  resendAvailableAt?: string;
}

export interface PaymentRepository {
  /** Asked without a session: the token is all it takes. */
  resolve(token: string, signal?: AbortSignal): Promise<PaymentView>;
  /** Where the card is written: the page of the provider, never one of YUNTOX. */
  checkout(token: string, idempotencyKey: string): Promise<{ checkoutUrl: string }>;
  linkOf(folio: string, signal?: AbortSignal): Promise<PaymentLink>;
  resendEmail(folio: string, idempotencyKey: string): Promise<PaymentLink>;
}
