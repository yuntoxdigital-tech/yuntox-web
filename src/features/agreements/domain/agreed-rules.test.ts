import { describe, expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { asCounterparty, asGuarantor } from './participation';
import * as rules from './rules';
import type { SafeguardId } from './safeguards';
import type { Agreement, CreatorRole } from './types';

const NOW = '2026-12-01T18:00:00.000Z';
const result = calculateQuote({
  name: 'Préstamo',
  principalCents: 1_000_000,
  interest: { method: 'fixed', amountCents: 0 },
  lateFee: { kind: 'daily', amountCents: 0 },
  frequency: 'monthly',
  customDays: 15,
  installmentCount: 2,
  startDate: '2026-12-01',
  firstPaymentDate: '2027-01-01',
});
if (!result.ok) throw new Error(result.error);
const quote = result.value;

const run = (agreement: Agreement, ...commands: AgreementCommand[]): Agreement =>
  commands.reduce((current, command) => {
    const next = applyCommand(current, command, NOW);
    if (!next.ok) throw new Error(`${command.type} refused`);
    return next.value;
  }, agreement);
const rejects = (agreement: Agreement, command: AgreementCommand) =>
  !applyCommand(agreement, command, NOW).ok;
const sent = (safeguards: SafeguardId[], role: CreatorRole = 'lender') =>
  run(createDraft('YTX-DEMO-00001', { role, counterpartyName: 'Daniela', quote, safeguards }, NOW), {
    type: 'send',
  });
/** Who answered did it from another account, so nobody stands in for anybody. */
const answered = (safeguards: SafeguardId[], role: CreatorRole = 'lender') =>
  run(sent(safeguards, role), { type: 'accept', name: 'Persona Ficticia' });
const asBorrower = (agreement: Agreement) => asCounterparty(agreement);
const confirm: AgreementCommand = { type: 'confirmData' };
const receive: AgreementCommand = { type: 'confirmDisbursement' };
const register: AgreementCommand = { type: 'registerPayment', installmentNumber: 1 };

describe('confirming the data before the documents', () => {
  const accepted = answered(['proofOfAddress']);

  it('is recorded once, by who delivers', () => {
    expect(rejects(accepted, confirm)).toBe(true);
    const confirmed = run(asBorrower(accepted), confirm);
    expect(confirmed.events.at(-1)?.type).toBe('confirmData');
    expect(rejects(confirmed, confirm)).toBe(true);
  });
});

describe('history', () => {
  it('keeps the state before, the state after and the version of each change', () => {
    const agreement = answered(['loanContract']);
    expect(agreement.events.map(({ type, from, to, version }) => [type, from, to, version])).toEqual([
      ['send', 'draft', 'sent', 1],
      ['accept', 'sent', 'accepted', 1],
    ]);
  });
});

describe('a trust request', () => {
  const active = answered([], 'borrower');

  it('takes installments as soon as it is accepted, and then it cannot be cancelled', () => {
    const asLender = asCounterparty(active);
    expect(active.status).toBe('active');
    expect(rules.canCancel(active)).toBe(true);
    expect(rejects(active, receive)).toBe(true);
    expect(rules.canRegisterPayment(asLender)).toBe(true);
    expect(rules.canCancel(asCounterparty(run(asLender, register)))).toBe(false);
  });
});

describe('who signs and formalizes', () => {
  const paid = run(answered(['promissoryNote', 'guarantor']), { type: 'payFee', method: 'spei' });
  const ready: Agreement = { ...paid, progress: { ...paid.progress, guarantor: 'confirmed' } };

  it('lets the guarantor sign only as itself and formalize nothing', () => {
    const guarantor = asGuarantor(ready);
    expect(rules.canSign(guarantor, 'guarantor')).toBe(true);
    expect(rules.canSign(guarantor, 'creator')).toBe(false);
    const signed: Agreement = {
      ...guarantor,
      progress: { ...guarantor.progress, signatures: ['creator', 'counterparty', 'guarantor'] },
    };
    expect(rules.canFormalize(signed)).toBe(false);
    expect(rejects(signed, { type: 'formalize' })).toBe(true);
  });
});

describe('a pledge', () => {
  it('is described in the agreement and asks for no file', () => {
    const agreement = answered(['pledge', 'loanContract', 'officialId', 'proofOfAddress']);
    expect(rules.requiredEvidence(agreement)).toEqual(['proofOfAddress']);
  });
});
