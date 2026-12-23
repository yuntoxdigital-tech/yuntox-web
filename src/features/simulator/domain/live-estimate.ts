import { calculateQuote, type LoanTerms } from '@/shared/domain/loan';

const DAYS_IN_REFERENCE_MONTH = 30;
const BPS_PER_UNIT = 10_000;

export interface LiveEstimate {
  monthlyRateBps: number;
  /** Late fee of 30 days as a share of the principal. Null when the fee is already a rate. */
  lateFeeBps: number | null;
}

const lateFeeReference = ({ lateFee, principalCents }: LoanTerms): number | null =>
  lateFee.kind === 'daily'
    ? ((lateFee.amountCents * DAYS_IN_REFERENCE_MONTH) / principalCents) * BPS_PER_UNIT
    : null;

/** Orientative figures for terms that may still change. Null when they do not make a valid loan. */
export function estimateLoan(terms: LoanTerms): LiveEstimate | null {
  const quote = calculateQuote(terms);
  return quote.ok
    ? { monthlyRateBps: quote.value.monthlyRateBps, lateFeeBps: lateFeeReference(terms) }
    : null;
}
