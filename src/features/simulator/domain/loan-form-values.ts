import { suggestFirstPayment, type LoanTerms } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { parseMoney, toAmountInput } from '@/shared/lib/money';
import { parseRate, toRateInput } from '@/shared/lib/rate';

/** What people type. Every number stays as text until it is valid. */
export interface LoanFormValues {
  name: string;
  principal: string;
  method: LoanTerms['interest']['method'];
  fixedInterest: string;
  /** Rate of one payment period, or of the whole loan with a single payment. */
  rate: string;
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

export const parseInteger = (text: string): number | null =>
  /^\d{1,4}$/.test(text.trim()) ? Number(text) : null;

/** Expects validated values. */
export function toTerms(values: LoanFormValues): LoanTerms {
  const { name, method, lateFeeKind, frequency, startDate, firstPaymentDate } = values;
  return {
    name: name.trim(),
    principalCents: parseMoney(values.principal) ?? 0,
    interest:
      method === 'fixed'
        ? { method, amountCents: parseMoney(values.fixedInterest) ?? 0 }
        : { method, periodRateBps: parseRate(values.rate) ?? 0 },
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

export const calculatorTypeFor = (method: LoanFormValues['method']): CalculatorType =>
  method === 'fixed' ? 'popular' : 'financial';

/** Amounts, rates and names start empty: nobody should agree to figures that they did not write. */
export const defaultFormValues = (type: CalculatorType, today: IsoDate): LoanFormValues => ({
  name: '',
  principal: '',
  method: type === 'popular' ? 'fixed' : 'simple',
  fixedInterest: '',
  rate: '',
  lateFeeKind: 'daily',
  dailyLateFee: '',
  lateFeeRate: '',
  frequency: 'monthly',
  customDays: '',
  installmentCount: '',
  startDate: today,
  firstPaymentDate: suggestFirstPayment(today, 'monthly', 15),
});

export function toFormValues(terms: LoanTerms): LoanFormValues {
  const { interest, lateFee } = terms;
  return {
    ...defaultFormValues(calculatorTypeFor(interest.method), terms.startDate),
    name: terms.name,
    principal: toAmountInput(terms.principalCents),
    method: interest.method,
    ...(interest.method === 'fixed'
      ? { fixedInterest: toAmountInput(interest.amountCents) }
      : { rate: toRateInput(interest.periodRateBps) }),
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
