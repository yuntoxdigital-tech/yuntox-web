'use client';

import { useWatch } from 'react-hook-form';
import { calculateQuote, type LoanTerms } from '@/shared/domain/loan';
import { loanFormSchema } from '../domain/loan-form-schema';
import { type LoanFormValues } from '../domain/loan-form-values';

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

/** Orientative figures that follow what is being typed. Null while the form has errors. */
export function useLiveEstimate(): LiveEstimate | null {
  const terms = loanFormSchema.safeParse(useWatch<LoanFormValues>()).data;
  if (!terms) return null;
  const quote = calculateQuote(terms);
  return quote.ok
    ? { monthlyRateBps: quote.value.monthlyRateBps, lateFeeBps: lateFeeReference(terms) }
    : null;
}
