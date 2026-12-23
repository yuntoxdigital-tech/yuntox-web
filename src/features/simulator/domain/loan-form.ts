import { z } from 'zod';
import {
  isLoanDate,
  isWithin,
  LIMIT_LABELS,
  LOAN_ISSUE_MESSAGES,
  LOAN_LIMITS,
  PAYMENT_FREQUENCIES,
  suggestFirstPayment,
  type LoanTerms,
  type Range,
} from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { parseMoney, toAmountInput } from '@/shared/lib/money';
import { parseRate, toRateInput } from '@/shared/lib/rate';

/** What people type. Every number stays as text until it is valid. */
export interface LoanFormValues {
  name: string;
  principal: string;
  method: LoanTerms['interest']['method'];
  fixedInterest: string;
  monthlyRate: string;
  lateFeeKind: LoanTerms['lateFee']['kind'];
  dailyLateFee: string;
  lateFeeRate: string;
  frequency: LoanTerms['frequency'];
  customDays: string;
  installmentCount: string;
  startDate: string;
  firstPaymentDate: string;
}

export type CalculatorType = 'popular' | 'financial';

const parseInteger = (text: string): number | null => (/^\d{1,4}$/.test(text.trim()) ? Number(text) : null);

type FieldName = keyof LoanFormValues;
type Parser = (text: string) => number | null;

interface NumericRule {
  field: FieldName;
  parse: Parser;
  range: Range;
  message: string;
  appliesTo?: (values: LoanFormValues) => boolean;
}

const RATE_MESSAGE = `Escribe un porcentaje ${LIMIT_LABELS.monthlyRate}, con punto decimal.`;

const NUMERIC_RULES: readonly NumericRule[] = [
  {
    field: 'principal',
    parse: parseMoney,
    range: LOAN_LIMITS.principalCents,
    message: `Escribe un monto ${LIMIT_LABELS.principal}.`,
  },
  {
    field: 'fixedInterest',
    parse: parseMoney,
    range: LOAN_LIMITS.fixedInterestCents,
    message: `Escribe un interés ${LIMIT_LABELS.fixedInterest}, con punto decimal.`,
    appliesTo: ({ method }) => method === 'fixed',
  },
  {
    field: 'monthlyRate',
    parse: parseRate,
    range: LOAN_LIMITS.monthlyRateBps,
    message: RATE_MESSAGE,
    appliesTo: ({ method }) => method !== 'fixed',
  },
  {
    field: 'dailyLateFee',
    parse: parseMoney,
    range: LOAN_LIMITS.dailyLateFeeCents,
    message: `Escribe un cargo ${LIMIT_LABELS.dailyLateFee}, con punto decimal.`,
    appliesTo: ({ lateFeeKind }) => lateFeeKind === 'daily',
  },
  {
    field: 'lateFeeRate',
    parse: parseRate,
    range: LOAN_LIMITS.monthlyRateBps,
    message: RATE_MESSAGE,
    appliesTo: ({ lateFeeKind }) => lateFeeKind === 'monthlyRate',
  },
  {
    field: 'customDays',
    parse: parseInteger,
    range: LOAN_LIMITS.customDays,
    message: `Escribe ${LIMIT_LABELS.customDays} días.`,
    appliesTo: ({ frequency }) => frequency === 'custom',
  },
  {
    field: 'installmentCount',
    parse: parseInteger,
    range: LOAN_LIMITS.installmentCount,
    message: `Escribe ${LIMIT_LABELS.installmentCount} pagos.`,
    appliesTo: ({ frequency }) => frequency !== 'single',
  },
];

function toTerms(values: LoanFormValues): LoanTerms {
  const { name, method, lateFeeKind, frequency, startDate, firstPaymentDate } = values;
  return {
    name: name.trim(),
    principalCents: parseMoney(values.principal) ?? 0,
    interest:
      method === 'fixed'
        ? { method, amountCents: parseMoney(values.fixedInterest) ?? 0 }
        : { method, monthlyRateBps: parseRate(values.monthlyRate) ?? 0 },
    lateFee:
      lateFeeKind === 'daily'
        ? { kind: lateFeeKind, amountCents: parseMoney(values.dailyLateFee) ?? 0 }
        : { kind: lateFeeKind, rateBps: parseRate(values.lateFeeRate) ?? 0 },
    frequency,
    customDays: frequency === 'custom' ? (parseInteger(values.customDays) ?? 0) : 15,
    installmentCount: frequency === 'single' ? 1 : (parseInteger(values.installmentCount) ?? 0),
    startDate,
    firstPaymentDate,
  };
}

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

export const calculatorTypeOf = ({ interest }: LoanTerms): CalculatorType =>
  interest.method === 'fixed' ? 'popular' : 'financial';

export const defaultFormValues = (type: CalculatorType, today: IsoDate): LoanFormValues => ({
  name: 'Préstamo para remodelación',
  principal: '10000',
  method: type === 'popular' ? 'fixed' : 'simple',
  fixedInterest: '1500',
  monthlyRate: '2',
  lateFeeKind: 'daily',
  dailyLateFee: '10',
  lateFeeRate: '2',
  frequency: 'monthly',
  customDays: '15',
  installmentCount: '12',
  startDate: today,
  firstPaymentDate: suggestFirstPayment(today, 'monthly', 15),
});

export function toFormValues(terms: LoanTerms): LoanFormValues {
  const { interest, lateFee } = terms;
  return {
    ...defaultFormValues(calculatorTypeOf(terms), terms.startDate),
    name: terms.name,
    principal: toAmountInput(terms.principalCents),
    method: interest.method,
    ...(interest.method === 'fixed'
      ? { fixedInterest: toAmountInput(interest.amountCents) }
      : { monthlyRate: toRateInput(interest.monthlyRateBps) }),
    lateFeeKind: lateFee.kind,
    ...(lateFee.kind === 'daily'
      ? { dailyLateFee: toAmountInput(lateFee.amountCents) }
      : { lateFeeRate: toRateInput(lateFee.rateBps) }),
    frequency: terms.frequency,
    customDays: String(terms.customDays),
    installmentCount: String(terms.installmentCount),
    startDate: terms.startDate,
    firstPaymentDate: terms.firstPaymentDate,
  };
}
