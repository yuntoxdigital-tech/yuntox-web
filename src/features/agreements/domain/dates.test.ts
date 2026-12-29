import { expect, it } from 'vitest';
import { daysBetween } from '@/shared/lib/dates';
import { buildExampleAgreements } from '../data/example-agreements';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { datesFromToday, isFirstPaymentPast, isNextInstallmentOverdue } from './rules';
import { viewOf } from './stage';
import type { Agreement } from './types';

const NOW = '2026-12-01T18:00:00.000Z';
const sample = buildExampleAgreements(new Date(NOW))[2] as Agreement;

const run = (agreement: Agreement, ...commands: AgreementCommand[]): Agreement =>
  commands.reduce((current, command) => {
    const result = applyCommand(current, command, NOW);
    if (!result.ok) throw new Error(`Rejected ${command.type}`);
    return result.value;
  }, agreement);

const draft = () =>
  createDraft(
    'YTX-1',
    { role: 'lender', counterpartyName: 'Daniela', quote: sample.quote, safeguards: [] },
    NOW,
  );
const agreement = run(draft(), { type: 'send' });

it('keeps the closing date of a record the server already closed', () => {
  const closed: Agreement = {
    ...agreement,
    status: 'cancelled',
    closingReason: 'expired',
    updatedAt: '2027-01-02T18:00:00.000Z',
  };
  expect(viewOf(closed, '2027-03-01').line).toBe('Venció sin respuesta el 02 ene 2027');
});

it('does not say that a payment with a later date is overdue', () => {
  const marked = { ...run(agreement, { type: 'accept' }), status: 'late' as const };
  expect(viewOf(marked, '2026-12-01').line).toMatch(/^Marcado con atraso: /);
  expect(isNextInstallmentOverdue(marked, '2026-12-01')).toBe(false);
  expect(viewOf(marked, '2027-06-01').line).toMatch(/^Hay un pago vencido: /);
});

it('does not share a schedule whose first payment passed', () => {
  const past = '2027-03-01T18:00:00.000Z';
  const terms = { counterpartyName: 'Daniela', quote: sample.quote };
  expect(applyCommand(draft(), { type: 'send' }, past).ok).toBe(false);
  expect(applyCommand(agreement, { type: 'changeTerms', terms }, past).ok).toBe(false);
  // A draft is still corrected, and somebody may accept and pay what is already due.
  expect(applyCommand(draft(), { type: 'changeTerms', terms }, past).ok).toBe(true);
  expect(isFirstPaymentPast(sample.quote, sample.quote.terms.firstPaymentDate)).toBe(false);
});

it('proposes new dates from today with the same conditions', () => {
  const { terms } = sample.quote;
  const next = datesFromToday(terms, '2027-03-01');
  expect(next).toMatchObject({
    ...terms,
    startDate: '2027-03-01',
    firstPaymentDate: next.firstPaymentDate,
  });
  expect(daysBetween(next.startDate, next.firstPaymentDate)).toBe(
    daysBetween(terms.startDate, terms.firstPaymentDate),
  );
});
