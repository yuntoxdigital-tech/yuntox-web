import { describe, expect, it } from 'vitest';
import { firstPaymentTiming } from './first-payment-timing';
import { defaultFormValues, type LoanFormValues } from './loan-form-values';

// One month after the start is 2027-01-28.
const form = (changes: Partial<LoanFormValues>): LoanFormValues => ({
  ...defaultFormValues('financial', '2026-12-28'),
  ...changes,
});

describe('first payment against one period', () => {
  it('tells a longer wait from a shorter one', () => {
    expect(firstPaymentTiming(form({ firstPaymentDate: '2027-02-28' }))).toBe('late');
    expect(firstPaymentTiming(form({ firstPaymentDate: '2027-01-10' }))).toBe('early');
    expect(firstPaymentTiming(form({}))).toBeNull();
  });

  it.each(['99999999', '366', '0', '1.5', ''])(
    'says nothing about an unusable interval (%s)',
    (customDays) => {
      expect(firstPaymentTiming(form({ frequency: 'custom', customDays }))).toBeNull();
    },
  );

  it.each([
    { frequency: 'single' },
    { method: 'fixed' },
    { firstPaymentDate: '2026-12-28' },
    { startDate: '' },
  ] as const)('does not apply to %o', (changes) => {
    expect(firstPaymentTiming(form({ firstPaymentDate: '2027-02-28', ...changes }))).toBeNull();
  });
});
