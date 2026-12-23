'use client';

import { useWatch } from 'react-hook-form';
import { estimateLoan, type LiveEstimate } from '../domain/live-estimate';
import { loanFormSchema } from '../domain/loan-form-schema';
import { type LoanFormValues } from '../domain/loan-form-values';

/** Follows what is being typed. Null while the form has errors. */
export function useLiveEstimate(): LiveEstimate | null {
  const terms = loanFormSchema.safeParse(useWatch<LoanFormValues>()).data;
  return terms ? estimateLoan(terms) : null;
}
