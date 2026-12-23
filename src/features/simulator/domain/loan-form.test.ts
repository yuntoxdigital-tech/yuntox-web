import { describe, expect, it } from 'vitest';
import { loanFormSchema } from './loan-form-schema';
import { defaultFormValues, toFormValues, type LoanFormValues } from './loan-form-values';

const TODAY = '2026-12-23';
const errorsFor = (changes: Partial<LoanFormValues>) =>
  loanFormSchema
    .safeParse({ ...defaultFormValues('popular', TODAY), ...changes })
    .error?.issues.map(({ path }) => path[0]) ?? [];

describe('loan form', () => {
  it.each(['popular', 'financial'] as const)('round-trips the %s defaults', (type) => {
    const terms = loanFormSchema.parse(defaultFormValues(type, TODAY));
    expect(loanFormSchema.parse(toFormValues(terms))).toEqual(terms);
  });

  it('suggests the first payment one month later', () => {
    expect(defaultFormValues('popular', '2026-01-31').firstPaymentDate).toBe('2026-02-28');
  });

  it('checks only the fields in use', () => {
    expect(errorsFor({ monthlyRate: 'x', lateFeeRate: 'x', customDays: '' })).toEqual([]);
    expect(errorsFor({ frequency: 'single', installmentCount: '' })).toEqual([]);
    expect(errorsFor({ frequency: 'custom', customDays: '' })).toEqual(['customDays']);
    expect(errorsFor({ method: 'simple', monthlyRate: '37' })).toEqual(['monthlyRate']);
  });

  it('rejects decimal commas and unreasonable years', () => {
    expect(errorsFor({ method: 'simple', monthlyRate: '2,5' })).toEqual(['monthlyRate']);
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
