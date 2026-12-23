import { describe, expect, it } from 'vitest';
import { addMonths, ageOn, businessDate, isIsoDate, monthsBetween } from './dates';
import { formatMoney, parseMoney, toAmountInput } from './money';
import { maskPhone } from './phone';

describe('money', () => {
  it.each([
    ['10,000.05', 1_000_005],
    ['2.', 200],
    ['958.3', 95_830],
    ['2.345', null],
    ['', null],
    ['-1', null],
  ])('parses %s', (text, expected) => expect(parseMoney(text)).toBe(expected));

  it('formats cents', () => expect(formatMoney(95_837)).toBe('$958.37'));

  it('round-trips an editable amount', () => {
    for (const cents of [0, 5, 95_833, 1_000_000]) expect(parseMoney(toAmountInput(cents))).toBe(cents);
  });
});

describe('dates', () => {
  it('clamps to the end of a leap February', () => expect(addMonths('2028-01-31', 1)).toBe('2028-02-29'));
  it('counts partial months', () => expect(monthsBetween('2026-01-01', '2026-02-15')).toBeCloseTo(1.5));
  it('rejects impossible dates', () => expect(isIsoDate('2026-02-30')).toBe(false));
  it('changes age on the birthday', () => {
    expect(ageOn('1990-06-15', '2026-06-14')).toBe(35);
    expect(ageOn('1990-06-15', '2026-06-15')).toBe(36);
  });
  it('uses the Mexico City calendar day', () =>
    expect(businessDate(new Date('2026-12-24T03:00:00Z'))).toBe('2026-12-23'));
});

it('masks the middle of a phone', () => expect(maskPhone('5512345678')).toBe('+52 55 •••• 5678'));
