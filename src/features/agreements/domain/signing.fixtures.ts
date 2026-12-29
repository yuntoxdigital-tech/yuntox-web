import { calculateQuote } from '@/shared/domain/loan';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import type { Agreement } from './types';

const quoted = calculateQuote({
  name: 'Préstamo de prueba',
  principalCents: 1_000_000,
  interest: { method: 'fixed', amountCents: 100_000 },
  frequency: 'monthly',
  customDays: 0,
  installmentCount: 4,
  startDate: '2027-01-01',
  firstPaymentDate: '2027-02-01',
  lateFee: { kind: 'daily', amountCents: 0 },
});
if (!quoted.ok) throw new Error(JSON.stringify(quoted.error));

export function run(agreement: Agreement, now: string, ...commands: AgreementCommand[]): Agreement {
  return commands.reduce((current, command) => {
    const result = applyCommand(current, command, now);
    if (!result.ok) throw new Error(`Rejected ${command.type}`);
    return result.value;
  }, agreement);
}

const BEFORE = '2026-11-30T18:00:00.000Z';

/** A loan with a contract, accepted, documented and paid: its documents can be prepared. */
export const ready = run(
  createDraft(
    'YTX-1',
    {
      role: 'lender',
      counterpartyName: 'Daniela',
      quote: quoted.value,
      safeguards: ['officialId', 'proofOfAddress', 'loanContract'],
    },
    BEFORE,
  ),
  BEFORE,
  { type: 'send' },
  { type: 'accept' },
  { type: 'submitEvidence', safeguard: 'proofOfAddress' },
  { type: 'payFee', method: 'card' },
);
