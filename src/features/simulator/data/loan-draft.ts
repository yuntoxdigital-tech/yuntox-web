import { loanTermsSchema, type LoanTerms } from '@/shared/domain/loan';
import { AppError } from '@/shared/http/app-error';
import { loanFormShape } from '../domain/loan-form-schema';
import type { LoanFormValues } from '../domain/loan-form-values';

/** Version 2 stores the rate of the payment period. Version 1 read it as monthly. */
const KEY = 'yuntox.loan-draft.v2';
const OUTDATED_KEY = 'yuntox.loan-draft';
const FORM_KEY = 'yuntox.simulator-form.v2';

/** Carries a simulation into a new agreement, also when signing in happens in between. */
export function saveLoanDraft(terms: LoanTerms): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(terms));
  } catch {
    throw new AppError('storage');
  }
}

const readStored = (key: string): unknown => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

export const readLoanDraft = (): LoanTerms | null => loanTermsSchema.safeParse(readStored(KEY)).data ?? null;

export const hasOutdatedLoanDraft = (): boolean => readStored(OUTDATED_KEY) !== null;

export const forgetOutdatedLoanDraft = (): void => sessionStorage.removeItem(OUTDATED_KEY);

export const clearLoanDraft = (): void => sessionStorage.removeItem(KEY);

/** What is in the simulator, complete or not, so leaving it in this tab loses nothing. */
export function saveSimulatorForm(values: LoanFormValues): void {
  try {
    sessionStorage.setItem(FORM_KEY, JSON.stringify(values));
  } catch {
    // Only a convenience: the calculator works without it.
  }
}

export const readSimulatorForm = (): LoanFormValues | null =>
  loanFormShape.safeParse(readStored(FORM_KEY)).data ?? null;
