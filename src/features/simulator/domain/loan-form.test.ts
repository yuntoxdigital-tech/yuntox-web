import { describe, expect, it } from 'vitest';
import { loanFormSchema, monthlyRateOf } from './loan-form-schema';
import {
  defaultFormValues,
  toFormValues,
  type CalculatorType,
  type LoanFormValues,
} from './loan-form-values';

const TODAY = '2026-12-23';
const filled = (type: CalculatorType): LoanFormValues => ({
  ...defaultFormValues(type, TODAY),
  principal: '10000',
  fixedInterest: '1500',
  rate: '2',
  dailyLateFee: '10',
  installmentCount: '12',
});
const errorsFor = (changes: Partial<LoanFormValues>) =>
  loanFormSchema.safeParse({ ...filled('popular'), ...changes }).error?.issues.map(({ path }) => path[0]) ??
  [];

describe('loan form', () => {
  it.each(['popular', 'financial'] as const)('round-trips the %s calculator', (type) => {
    const terms = loanFormSchema.parse(filled(type));
    expect(loanFormSchema.parse(toFormValues(terms))).toEqual(terms);
  });

  it('starts without invented figures and asks for them', () => {
    const fields = loanFormSchema
      .safeParse(defaultFormValues('popular', TODAY))
      .error?.issues.map(({ path }) => path[0]);
    expect(fields).toEqual(['principal', 'fixedInterest', 'dailyLateFee', 'installmentCount']);
  });

  it('suggests the first payment one month later', () => {
    expect(defaultFormValues('popular', '2026-01-31').firstPaymentDate).toBe('2026-02-28');
  });

  it('checks only the fields in use', () => {
    expect(errorsFor({ rate: 'x', lateFeeRate: 'x', customDays: '' })).toEqual([]);
    expect(errorsFor({ frequency: 'single', installmentCount: '' })).toEqual([]);
    expect(errorsFor({ frequency: 'custom', customDays: '' })).toEqual(['customDays']);
    expect(errorsFor({ method: 'simple', rate: 'x' })).toEqual(['rate']);
  });

  it('keeps the yearly equivalence exact', () => {
    const yearly = (changes: Partial<LoanFormValues>) =>
      ((monthlyRateOf({ ...filled('financial'), rate: '1', ...changes }) ?? 0) * 12) / 100;
    expect(yearly({ frequency: 'weekly' }).toFixed(2)).toBe('52.00');
    expect(yearly({ frequency: 'custom', customDays: '10' }).toFixed(2)).toBe('36.50');
    expect(yearly({ frequency: 'custom', customDays: '7' }).toFixed(2)).toBe('52.14');
  });

  it('has an equivalence as soon as the rate and the frequency are usable', () => {
    const empty = {
      ...defaultFormValues('financial', TODAY),
      rate: '2',
      startDate: '',
      firstPaymentDate: '',
    };
    expect(monthlyRateOf(empty)).toBe(200);
    expect(monthlyRateOf({ ...empty, frequency: 'custom' })).toBeNull();
    expect(monthlyRateOf({ ...empty, frequency: 'single' })).toBeNull();
  });

  it('puts no cap on the ordinary rate and only refuses what would overflow', () => {
    const elevenDays = { method: 'simple', frequency: 'custom', customDays: '11' } as const;
    expect(errorsFor({ ...elevenDays, rate: '13.03' })).toEqual([]);
    expect(errorsFor({ method: 'simple', rate: '9999.99' })).toEqual([]);
    expect(errorsFor({ method: 'simple', rate: '10000' })).toEqual(['rate']);
  });

  it('rejects decimal commas and unreasonable years', () => {
    expect(errorsFor({ method: 'simple', rate: '2,5' })).toEqual(['rate']);
    expect(errorsFor({ startDate: '9999-06-01', firstPaymentDate: '9999-07-01' })).toEqual([
      'startDate',
      'firstPaymentDate',
    ]);
  });

  it('reports amounts and dates out of range', () => {
    expect(errorsFor({ principal: '199.99', firstPaymentDate: TODAY })).toEqual([
      'principal',
      'firstPaymentDate',
    ]);
  });
});
