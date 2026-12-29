import { parseMoney } from '@/shared/lib/money';
import { parseRate } from '@/shared/lib/rate';
import { parseInteger, type LoanFormValues } from './loan-form-values';

export type LoanField = keyof LoanFormValues;

const PARSERS: Partial<Record<LoanField, (text: string) => number | null>> = {
  principal: parseMoney,
  fixedInterest: parseMoney,
  dailyLateFee: parseMoney,
  rate: parseRate,
  lateFeeRate: parseRate,
  customDays: parseInteger,
  installmentCount: parseInteger,
};

/** Fields that no longer say what they said in the version being corrected. */
export function changedFields(original: LoanFormValues, current: LoanFormValues): Set<LoanField> {
  const meaning = (values: LoanFormValues, field: LoanField) => {
    const text = values[field].trim();
    return PARSERS[field]?.(text) ?? text;
  };
  return new Set(
    (Object.keys(original) as LoanField[]).filter(
      (field) => meaning(original, field) !== meaning(current, field),
    ),
  );
}
