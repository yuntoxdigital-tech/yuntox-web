import { expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { SIGNING_PARTIES } from '@/shared/domain/signing';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import {
  isDocumentsComplete,
  isFeeSettled,
  isFullySigned,
  isGuarantorReady,
  isOperational,
  isClosed,
} from './rules';
import { isReinforced, SAFEGUARD_IDS, type SafeguardId } from './safeguards';
import { asGuarantor, mergeGuarantor } from './participation';
import type { Agreement } from './types';

const quote = calculateQuote({
  name: 'Préstamo',
  principalCents: 1_000_000,
  interest: { method: 'fixed', amountCents: 100_000 },
  lateFee: { kind: 'daily', amountCents: 0 },
  frequency: 'monthly',
  customDays: 15,
  installmentCount: 2,
  startDate: '2027-01-01',
  firstPaymentDate: '2027-02-01',
});
if (!quote.ok) throw new Error(quote.error);
const terms = { counterpartyName: 'Daniela', quote: quote.value };

const contact = { name: 'Persona Aval', whatsapp: '5500000012', email: 'aval@example.com' };

const COMMANDS: AgreementCommand[] = [
  { type: 'changeTerms', terms },
  { type: 'send' },
  { type: 'accept' },
  { type: 'requestAdjustments' },
  { type: 'decline' },
  { type: 'cancel' },
  { type: 'resendGuarantorInvite' },
  { type: 'replaceGuarantor', guarantorContact: { ...contact, whatsapp: '5500000013' } },
  { type: 'replaceGuarantor', guarantorContact: { ...contact, whatsapp: '5500000014' } },
  { type: 'acceptGuarantee', version: '0.1' },
  { type: 'declineGuarantee' },
  {
    type: 'submitGuarantorProof',
    file: { id: 'f', name: 'a.pdf', type: 'application/pdf', size: 1 },
    name: 'Persona Aval',
    email: 'aval@example.com',
  },
  { type: 'startPayment' },
  { type: 'payFee', method: 'spei' },
  { type: 'formalize' },
  { type: 'confirmDisbursement' },
  { type: 'confirmData' },
  ...SAFEGUARD_IDS.flatMap((safeguard): AgreementCommand[] => [
    { type: 'submitEvidence', safeguard },
    { type: 'rejectEvidence', safeguard, reason: 'Ilegible' },
  ]),
  ...SIGNING_PARTIES.map((party): AgreementCommand => ({ type: 'sign', party })),
  ...[1, 2, 3].map((installmentNumber): AgreementCommand => ({ type: 'registerPayment', installmentNumber })),
];

const apply = (agreement: Agreement, command: AgreementCommand) =>
  applyCommand(agreement, command, '2026-12-23T00:00:00.000Z');

/** The parties act on the record; the guarantor, on what it reads of it. */
const nextOf = (agreement: Agreement): Agreement[] =>
  COMMANDS.flatMap((command) => {
    const mine = apply(agreement, command);
    const theirs = apply(asGuarantor(agreement), command);
    return [
      ...(mine.ok ? [mine.value] : []),
      ...(theirs.ok ? [mergeGuarantor(agreement, theirs.value)] : []),
    ];
  });

/** Every agreement that some sequence of commands can produce. */
function explore(safeguards: SafeguardId[]): Agreement[] {
  const keyOf = ({ status, progress }: Agreement): string =>
    JSON.stringify([status, { ...progress, invitation: 0, guarantorResponse: 0 }]);
  const start = createDraft('YTX-1', { role: 'lender', safeguards, ...terms }, '2026-12-23T00:00:00.000Z');
  const found = new Map([[keyOf(start), start]]);
  for (const agreement of found.values()) {
    for (const next of nextOf(agreement)) if (!found.has(keyOf(next))) found.set(keyOf(next), next);
  }
  return [...found.values()];
}

const COMBINATIONS: SafeguardId[][] = [
  [],
  ['officialId'],
  ['loanContract'],
  ['guarantor'],
  ['officialId', 'pledge'],
  ['officialId', 'promissoryNote', 'guarantor'],
];

it.each(COMBINATIONS.map((safeguards) => [safeguards]))(
  'no order of steps skips a rule with %j',
  (safeguards) => {
    const agreements = explore(safeguards);
    for (const agreement of agreements) {
      const { status, progress } = agreement;
      // A trust agreement runs without requirements: its documents stay as a pending list.
      if (isOperational(agreement) && isReinforced(safeguards)) {
        expect(isDocumentsComplete(agreement) && isGuarantorReady(agreement)).toBe(true);
        expect(isFeeSettled(agreement) && isFullySigned(agreement)).toBe(true);
      }
      if (isClosed(agreement)) expect(progress.feePaidWith).toBeNull();
      // Only a finished agreement may have nothing left to do.
      if (nextOf(agreement).length === 0) expect(['settled', 'declined', 'cancelled']).toContain(status);
    }
    expect(agreements.some(({ status }) => status === 'settled')).toBe(true);
  },
);
