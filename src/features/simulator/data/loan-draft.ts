import { loanTermsSchema, type LoanTerms } from '@/shared/domain/loan';

const KEY = 'yuntox.loan-draft';

/** Carries a simulation into a new agreement, also when signing in happens in between. */
export const saveLoanDraft = (terms: LoanTerms): void => sessionStorage.setItem(KEY, JSON.stringify(terms));

export function readLoanDraft(): LoanTerms | null {
  try {
    return loanTermsSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null')).data ?? null;
  } catch {
    return null;
  }
}

export const clearLoanDraft = (): void => sessionStorage.removeItem(KEY);
