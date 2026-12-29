import { describe, expect, it } from 'vitest';
import { daysBetween } from '@/shared/lib/dates';
import { calculateQuote, installmentTotals } from './engine';
import type { LoanQuote, LoanTerms } from './types';

const terms = (overrides: Partial<LoanTerms> = {}): LoanTerms => ({
  name: 'Prueba',
  principalCents: 1_000_000,
  interest: { method: 'fixed', amountCents: 150_000 },
  lateFee: { kind: 'daily', amountCents: 1_000 },
  frequency: 'monthly',
  customDays: 15,
  installmentCount: 12,
  startDate: '2026-11-15',
  firstPaymentDate: '2026-12-15',
  ...overrides,
});

function quote(overrides: Partial<LoanTerms> = {}): LoanQuote {
  const result = calculateQuote(terms(overrides));
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

const issue = (overrides: Partial<LoanTerms>) => {
  const result = calculateQuote(terms(overrides));
  return result.ok ? null : result.error;
};

const sumPayments = ({ installments }: LoanQuote) =>
  installments.reduce((sum, { paymentCents }) => sum + paymentCents, 0);

describe('fixed interest', () => {
  it('totals 11,500 and adjusts the last installment', () => {
    const result = quote();
    expect(result.regularPaymentCents).toBe(95_833);
    expect(result.installments.at(-1)).toMatchObject({
      paymentCents: 95_837,
      balanceCents: 0,
      date: '2027-11-15',
    });
    expect(sumPayments(result)).toBe(1_150_000);
    expect(result.monthlyRateBps).toBe(125);
  });

  it('keeps the original day of month after a shorter month', () => {
    const result = quote({ installmentCount: 4, startDate: '2027-01-01', firstPaymentDate: '2027-01-31' });
    expect(result.installments.map(({ date }) => date)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ]);
  });

  it.each([
    ['weekly', 7],
    ['every15Days', 15],
    ['custom', 10],
  ] as const)('spaces %s payments by %i days', (frequency, days) => {
    const [first, second] = quote({ frequency, customDays: 10, installmentCount: 3 }).installments;
    expect(daysBetween(first?.date ?? '', second?.date ?? '')).toBe(days);
  });

  it('ignores the count for a single payment', () => {
    const result = quote({
      frequency: 'single',
      installmentCount: 0,
      interest: { method: 'fixed', amountCents: 0 },
    });
    expect(result.installments).toHaveLength(1);
    expect(result.totalCents).toBe(1_000_000);
  });

  it('never drops an installment below one peso', () => {
    const result = quote({
      principalCents: 99_950,
      interest: { method: 'fixed', amountCents: 0 },
      installmentCount: 999,
      frequency: 'weekly',
    });
    expect(Math.min(...result.installments.map(({ paymentCents }) => paymentCents))).toBeGreaterThanOrEqual(
      100,
    );
    expect(sumPayments(result)).toBe(99_950);
  });
});

describe('rate interest', () => {
  it('charges simple interest over the initial principal', () => {
    const result = quote({ interest: { method: 'simple', periodRateBps: 200 } });
    expect(result.interestCents).toBe(240_000);
    expect(result.installments.every(({ split }) => split?.interestCents === 20_000)).toBe(true);
  });

  it('charges compound interest over the outstanding balance', () => {
    const result = quote({ interest: { method: 'compound', periodRateBps: 200 } });
    expect(result.regularPaymentCents).toBe(94_560);
    expect(result.installments[0]?.split).toEqual({ interestCents: 20_000, principalCents: 74_560 });
    expect(result.installments.at(-1)?.balanceCents).toBe(0);
    expect(result.interestCents + 1_000_000).toBe(result.totalCents);
  });

  it('rejects the schedules the prototype resolved with zero or balloon payments', () => {
    const compound = (periodRateBps: number) => ({ method: 'compound', periodRateBps }) as const;
    expect(issue({ interest: compound(1_000), installmentCount: 200 })).toBe('loanNeverAmortizes');
    expect(issue({ interest: compound(300), installmentCount: 360 })).toBe('loanNeverAmortizes');
    expect(issue({ interest: compound(1_000), installmentCount: 117 })).toBe('loanNeverAmortizes');
  });

  it('accepts high rates while the last payment stays close to the others', () => {
    const result = quote({ interest: { method: 'compound', periodRateBps: 3_600 } });
    expect(result.installments.at(-1)?.paymentCents).toBeCloseTo(result.regularPaymentCents, -3);
  });
});

describe('rate of the chosen period', () => {
  const simple = (periodRateBps: number) => ({ method: 'simple', periodRateBps }) as const;

  // Official cases: $10,000 at 1.33% in 12 monthly payments.
  it.each([
    ['simple', 96_633, 96_637, 1_159_600],
    ['compound', 90_712, 90_711, 1_088_543],
  ] as const)('matches the official %s case', (method, regular, last, total) => {
    const result = quote({ interest: { method, periodRateBps: 133 } });
    expect(result.regularPaymentCents).toBe(regular);
    expect(result.installments.at(-1)?.paymentCents).toBe(last);
    expect(result.totalCents).toBe(total);
    expect(result.monthlyRateBps).toBe(133);
  });

  it.each(['simple', 'compound'] as const)('splits the capital without a rate (%s)', (method) => {
    const result = quote({ interest: { method, periodRateBps: 0 } });
    expect(result.regularPaymentCents).toBe(83_333);
    expect(result.installments.at(-1)?.paymentCents).toBe(83_337);
    expect(result.totalCents).toBe(1_000_000);
  });

  // 1% of $10,000 on each of 12 payments, whatever the frequency.
  it.each([
    ['weekly', 433],
    ['every15Days', 200],
    ['monthly', 100],
    ['custom', 304],
  ] as const)('charges the %s rate every period', (frequency, monthlyEquivalent) => {
    const result = quote({
      interest: simple(100),
      frequency,
      customDays: 10,
      firstPaymentDate: '2026-12-15',
    });
    expect(result.interestCents).toBe(120_000);
    expect(result.monthlyRateBps).toBe(monthlyEquivalent);
  });

  it('reads the rate of a single payment as the total one', () => {
    const result = quote({ interest: simple(2_400), frequency: 'single', firstPaymentDate: '2027-11-15' });
    expect(result.interestCents).toBe(240_000);
    expect(result.monthlyRateBps).toBe(200);
  });

  it.each(['simple', 'compound'] as const)('adds no interest for a longer first wait (%s)', (method) => {
    const interest = { method, periodRateBps: 200 };
    const regular = quote({ interest });
    const late = quote({ interest, firstPaymentDate: '2027-01-15' });
    expect(late.interestCents).toBe(regular.interestCents);
    expect(late.installments.map(({ paymentCents }) => paymentCents)).toEqual(
      regular.installments.map(({ paymentCents }) => paymentCents),
    );
  });

  // The rate is an open field. What stays is a technical limit against overflow.
  it('puts no cap on the ordinary rate, however high its monthly equivalent', () => {
    expect(issue({ interest: simple(831), frequency: 'weekly' })).toBeNull();
    expect(issue({ interest: simple(1_303), frequency: 'custom', customDays: 11 })).toBeNull();
    expect(issue({ interest: simple(999_999) })).toBeNull();
    expect(issue({ interest: simple(1_000_000) })).toBe('interestOutOfRange');
  });

  it('accepts long schedules whose rounded parts would repay the capital too soon', () => {
    const result = quote({
      principalCents: 200_000,
      installmentCount: 999,
      firstPaymentDate: '2026-11-22',
      frequency: 'weekly',
      interest: simple(50),
    });
    expect(sumPayments(result)).toBe(result.totalCents);
    expect(result.installments.at(-1)?.balanceCents).toBe(0);
  });
});

describe('totals row', () => {
  it.each([
    { method: 'fixed', amountCents: 150_000 },
    { method: 'simple', periodRateBps: 133 },
    { method: 'compound', periodRateBps: 133 },
  ] as const)('adds up the rows ($method)', (interest) => {
    const result = quote({ interest });
    expect(installmentTotals(result.installments)).toEqual({
      paymentCents: result.totalCents,
      split:
        interest.method === 'fixed'
          ? null
          : { interestCents: result.interestCents, principalCents: 1_000_000 },
    });
  });
});

describe('validation', () => {
  it.each([
    ['principalOutOfRange', { principalCents: 19_999 }],
    ['principalOutOfRange', { principalCents: 30_000_001 }],
    ['interestOutOfRange', { interest: { method: 'fixed', amountCents: 10_000_000 } }],
    ['interestOutOfRange', { interest: { method: 'simple', periodRateBps: 1_000_000 } }],
    ['lateFeeOutOfRange', { lateFee: { kind: 'daily', amountCents: 10_000 } }],
    ['customDaysOutOfRange', { frequency: 'custom', customDays: 0 }],
    ['installmentCountOutOfRange', { installmentCount: 1_000 }],
    ['endOutOfRange', { installmentCount: 999, frequency: 'monthly' }],
    ['datesOutOfRange', { startDate: '9999-06-01', firstPaymentDate: '9999-07-01' }],
    ['firstPaymentNotAfterStart', { firstPaymentDate: '2026-11-15' }],
    [
      'paymentTooSmall',
      { principalCents: 20_000, interest: { method: 'fixed', amountCents: 0 }, installmentCount: 201 },
    ],
  ] as const)('reports %s', (expected, overrides) => {
    expect(issue(overrides as Partial<LoanTerms>)).toBe(expected);
  });
});
