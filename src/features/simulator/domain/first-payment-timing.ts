import { isLoanDate, isWithin, LOAN_LIMITS, suggestFirstPayment } from '@/shared/domain/loan';
import { parseInteger, type LoanFormValues } from './loan-form-values';

/**
 * Whether the first payment is more or less than one period after the start. Null when it is exactly one, when
 * the form is not complete enough to tell, and for popular or single payment loans, where it changes nothing.
 */
export function firstPaymentTiming(values: LoanFormValues): 'late' | 'early' | null {
  const { method, frequency, startDate, firstPaymentDate } = values;
  const customDays = parseInteger(values.customDays) ?? 0;
  if (method === 'fixed' || frequency === 'single') return null;
  if (frequency === 'custom' && !isWithin(customDays, LOAN_LIMITS.customDays)) return null;
  if (!isLoanDate(startDate) || !isLoanDate(firstPaymentDate) || firstPaymentDate <= startDate) return null;
  const regular = suggestFirstPayment(startDate, frequency, customDays);
  if (firstPaymentDate === regular) return null;
  return firstPaymentDate > regular ? 'late' : 'early';
}
