import { z } from 'zod';
import { isLoanDate, isWithin, LOAN_ISSUE_MESSAGES, PAYMENT_FREQUENCIES } from '@/shared/domain/loan';
import { NUMERIC_RULES } from './loan-form-rules';
import { toTerms } from './loan-form-values';

const text = z.string();

export const loanFormSchema = z
  .object({
    name: text.max(80, 'Usa hasta 80 caracteres.'),
    principal: text,
    method: z.enum(['fixed', 'simple', 'compound']),
    fixedInterest: text,
    monthlyRate: text,
    lateFeeKind: z.enum(['daily', 'monthlyRate']),
    dailyLateFee: text,
    lateFeeRate: text,
    frequency: z.enum(PAYMENT_FREQUENCIES),
    customDays: text,
    installmentCount: text,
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
