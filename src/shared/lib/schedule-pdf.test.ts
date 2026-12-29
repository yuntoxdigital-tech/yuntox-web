import { expect, it } from 'vitest';
import { calculateQuote, type LoanInterest } from '../domain/loan';
import { scheduleColumns } from './schedule-pdf';

const columns = (interest: LoanInterest) => {
  const quote = calculateQuote({
    name: '',
    principalCents: 1_000_000,
    interest,
    lateFee: { kind: 'daily', amountCents: 0 },
    frequency: 'monthly',
    customDays: 15,
    installmentCount: 12,
    startDate: '2027-01-01',
    firstPaymentDate: '2027-02-01',
  });
  if (!quote.ok) throw new Error(quote.error);
  return scheduleColumns(quote.value);
};

it('ends the printed schedule with its totals', () => {
  expect(columns({ method: 'compound', periodRateBps: 133 })).toEqual({
    head: ['N.º', 'Fecha', 'Pago', 'Interés', 'Capital', 'Saldo'],
    totals: ['', 'Totales', '$10,885.43', '$885.43', '$10,000.00', ''],
  });
  expect(columns({ method: 'fixed', amountCents: 150_000 })).toEqual({
    head: ['N.º', 'Fecha', 'Pago', 'Restante'],
    totals: ['', 'Totales', '$11,500.00', ''],
  });
});
