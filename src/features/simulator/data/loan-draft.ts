import { loanTermsSchema, type LoanTerms } from '@/shared/domain/loan';
import { AppError } from '@/shared/http/app-error';

const KEY = 'yuntox.loan-draft';

/** Carries a simulation into a new agreement, also when signing in happens in between. */
export function saveLoanDraft(terms: LoanTerms): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(terms));
  } catch {
    throw new AppError('storage');
  }
}

export function readLoanDraft(): LoanTerms | null {
  try {
    return loanTermsSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null')).data ?? null;
  } catch {
    return null;
  }
}

export const clearLoanDraft = (): void => sessionStorage.removeItem(KEY);
