import { calculateQuote, loanQuoteSchema, type LoanQuote, type LoanTerms } from '@/shared/domain/loan';
import { IS_DEMO } from '@/shared/config/env';
import { apiRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';

export type LoanCalculator = (terms: LoanTerms) => Promise<LoanQuote>;

const calculateLocally: LoanCalculator = async (terms) => {
  const result = calculateQuote(terms);
  if (!result.ok) throw new AppError('validation', result.error);
  return result.value;
};

/** Assumed contract until the OpenAPI document is published. */
const calculateRemotely: LoanCalculator = (terms) =>
  apiRequest('/simulations', { method: 'POST', body: terms, schema: loanQuoteSchema });

export const calculateLoan: LoanCalculator = IS_DEMO ? calculateLocally : calculateRemotely;
