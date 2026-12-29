import { z } from 'zod';
import {
  isLoanDate,
  isWithin,
  LOAN_ISSUE_MESSAGES,
  LOAN_LIMITS,
  monthlyEquivalentBps,
  PAYMENT_FREQUENCIES,
} from '@/shared/domain/loan';
import { parseRate } from '@/shared/lib/rate';
import { NUMERIC_RULES } from './loan-form-rules';
import { parseInteger, toTerms, type LoanFormValues } from './loan-form-values';

const text = z.string();

/** Only the shape, which also describes a half-filled form. */
export const loanFormShape = z.object({
  name: text,
  principal: text,
  method: z.enum(['fixed', 'simple', 'compound']),
  fixedInterest: text,
  rate: text,
  lateFeeKind: z.enum(['daily', 'monthlyRate']),
  dailyLateFee: text,
  lateFeeRate: text,
  frequency: z.enum(PAYMENT_FREQUENCIES),
  customDays: text,
  installmentCount: text,
  startDate: text,
  firstPaymentDate: text,
});

/** Unrounded monthly equivalent of the written rate. Null until the rate and its period are known. */
export function monthlyRateOf(values: LoanFormValues): number | null {
  const { method, frequency, startDate, firstPaymentDate } = values;
  const rate = parseRate(values.rate);
  const customDays = parseInteger(values.customDays) ?? 0;
  if (method === 'fixed' || rate === null) return null;
  if (frequency === 'custom' && !isWithin(customDays, LOAN_LIMITS.customDays)) return null;
  // Only the period of a single payment depends on the dates.
  const hasPeriod = isLoanDate(startDate) && isLoanDate(firstPaymentDate) && firstPaymentDate > startDate;
  if (frequency === 'single' && !hasPeriod) return null;
  const schedule = { frequency, customDays, installmentCount: 1, startDate, firstPaymentDate };
  return monthlyEquivalentBps(schedule, rate);
}

export const loanFormSchema = loanFormShape
  .extend({
    name: text.max(80, 'Usa hasta 80 caracteres.'),
    startDate: text.refine(isLoanDate, LOAN_ISSUE_MESSAGES.datesOutOfRange),
    firstPaymentDate: text.refine(isLoanDate, LOAN_ISSUE_MESSAGES.datesOutOfRange),
  })
  .superRefine((values, context) => {
    for (const { field, parse, range, message, appliesTo } of NUMERIC_RULES) {
      const parsed = parse(values[field]);
      const isValid = parsed !== null && isWithin(parsed, range);
      if (!isValid && (appliesTo?.(values) ?? true))
        context.addIssue({ code: 'custom', path: [field], message });
    }
    if (values.firstPaymentDate <= values.startDate) {
      context.addIssue({
        code: 'custom',
        path: ['firstPaymentDate'],
        message: 'Debe ser posterior al inicio del préstamo.',
      });
    }
  })
  .transform(toTerms);
