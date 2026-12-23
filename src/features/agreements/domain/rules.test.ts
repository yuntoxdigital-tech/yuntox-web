import { expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { isSafeguardReady, upcomingInstallment } from './rules';
import { matchesSearch } from './search';
import type { Agreement } from './types';

const [sample] = buildExampleAgreements(new Date('2026-12-23T18:00:00.000Z'));
if (!sample) throw new Error('Missing examples');
const [first, second] = sample.quote.installments;
if (!first || !second) throw new Error('Missing installments');

const running = (paidInstallments: number): Agreement => ({
  ...sample,
  status: 'active',
  progress: { ...sample.progress, paidInstallments },
});

it('finds the installment to pay first among running agreements', () => {
  const settled: Agreement = { ...sample, status: 'settled' };
  expect(upcomingInstallment([running(1), running(0)], first.date)).toMatchObject({
    date: first.date,
    isOverdue: false,
  });
  expect(upcomingInstallment([running(0)], second.date)).toMatchObject({ isOverdue: true });
  expect(upcomingInstallment([settled], first.date)).toBeUndefined();
});

it('gives every document of an operational agreement as ready', () => {
  const accepted: Agreement = { ...sample, status: 'accepted' };
  for (const id of ['loanContract', 'promissoryNote'] as const) {
    expect(isSafeguardReady(accepted, id)).toBe(false);
    expect(isSafeguardReady(running(0), id)).toBe(true);
  }
});

it('finds agreements with or without accents', () => {
  const named = { ...sample, counterpartyName: 'José Muñoz' };
  for (const search of ['jose', 'JOSÉ', 'munoz']) expect(matchesSearch(named, search)).toBe(true);
  expect(matchesSearch(named, 'pedro')).toBe(false);
});
