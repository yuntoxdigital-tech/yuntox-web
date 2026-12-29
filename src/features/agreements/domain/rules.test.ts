import { expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { describeEvent } from './labels';
import { currentStatus, isInstallmentOverdue, isSafeguardReady, upcomingInstallment } from './rules';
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

it('is late by date, without waiting for somebody to mark it', () => {
  const [, , third, fourth] = sample.quote.installments;
  if (!third || !fourth) throw new Error('Missing installments');
  const agreement = running(1);
  const overdue = [first, second, third, fourth].map((installment) =>
    isInstallmentOverdue(agreement, installment, fourth.date),
  );
  // The first one is paid and the fourth is due today.
  expect(overdue).toEqual([false, true, true, false]);
  expect(currentStatus(agreement, fourth.date)).toBe('late');
  expect(currentStatus(agreement, second.date)).toBe('active');
  expect(currentStatus({ ...agreement, status: 'late' }, first.date)).toBe('late');
  expect(currentStatus({ ...agreement, status: 'settled' }, fourth.date)).toBe('settled');
});

it('describes events with a missing or unknown subject', () => {
  const at = '2026-12-23T18:00:00.000Z';
  expect(describeEvent({ type: 'payFee', at, subject: 'spei' }, sample)).toBe(
    'Servicio pagado: Transferencia SPEI',
  );
  expect(describeEvent({ type: 'payFee', at, subject: 'cash' }, sample)).toBe('Servicio pagado');
  expect(describeEvent({ type: 'registerPayment', at }, sample)).toBe('Cuota registrada');
  expect(describeEvent({ type: 'verifyEvidence', at, subject: 'toString' }, sample)).toBe('Revisado');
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
