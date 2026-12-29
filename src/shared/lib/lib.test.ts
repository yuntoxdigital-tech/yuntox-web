import { businessInstant } from './dates';
import { describe, expect, it } from 'vitest';
import { addMonths, ageOn, businessDate, isIsoDate, monthsBetween } from './dates';
import { formatMoney, parseMoney, toAmountInput } from './money';
import { toInternalPath } from './internal-path';
import { toPrintableText } from './printable-text';
import { maskPhone, toNationalPhone } from './phone';

describe('money', () => {
  it.each([
    ['10,000.05', 1_000_005],
    ['2.', 200],
    ['958.3', 95_830],
    ['2.345', null],
    ['1,234,567.89', 123_456_789],
    ['2,5', null],
    ['10,00', null],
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

it.each([
  ['55 1234 5678', '5512345678'],
  ['+52 55 1234 5678', '5512345678'],
  ['5212345678', '5212345678'],
])('reads the pasted phone %s', (text, expected) => expect(toNationalPhone(text)).toBe(expected));

describe('internal path', () => {
  it.each(['/agreements?role=borrower', '/home#top'])('keeps %s', (path) =>
    expect(toInternalPath(path, '/home')).toBe(path),
  );
  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/.//evil.example',
    '',
    null,
  ])('rejects %j', (path) => expect(toInternalPath(path, '/fallback')).toBe('/fallback'));
});

it('prints only what the PDF fonts can draw', () => {
  expect(toPrintableText('Préstamo de Muñoz · N.º 1')).toBe('Préstamo de Muñoz · N.º 1');
  expect(toPrintableText('Novák 🚗 北')).toBe('Novák ? ?');
  expect(toPrintableText('Dvořák')).toBe('Dvorák');
});

it('reads the wall time of Mexico City whatever the zone of the server, also across days', () => {
  expect(businessInstant('2026-12-29 10:11:53')).toBe('2026-12-29T16:11:53.000Z');
  expect(businessInstant('2026-12-31 23:30:00')).toBe('2027-01-01T05:30:00.000Z');
});
