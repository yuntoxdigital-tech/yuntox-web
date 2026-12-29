import { LIMIT_LABELS, LOAN_LIMITS, type Range } from '@/shared/domain/loan';
import { parseMoney } from '@/shared/lib/money';
import { parseRate } from '@/shared/lib/rate';
import { parseInteger, type LoanFormValues } from './loan-form-values';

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

/** Range and message of each number, and when it is in use. */
export const NUMERIC_RULES: readonly NumericRule[] = [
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
    field: 'rate',
    parse: parseRate,
    range: LOAN_LIMITS.periodRateBps,
    message: 'Escribe un porcentaje, con punto decimal.',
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
