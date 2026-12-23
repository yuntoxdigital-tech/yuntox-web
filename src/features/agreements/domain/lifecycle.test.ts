import { describe, expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { formalizationFee } from './formalization-fee';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { feeTotalCents, isNextInstallmentOverdue } from './rules';
import { matchesSearch } from './search';
import type { SafeguardId } from './safeguards';
import type { Agreement } from './types';

const NOW = '2026-12-23T18:00:00.000Z';
const [sample, other] = buildExampleAgreements(new Date(NOW));
if (!sample || !other) throw new Error('Missing examples');

const draft = (safeguards: SafeguardId[] = []): Agreement =>
  createDraft(
    'YTX-2026-00478',
    { role: 'lender', counterpartyName: 'Daniela', quote: sample.quote, safeguards },
    NOW,
  );

const run = (agreement: Agreement, ...commands: AgreementCommand[]): Agreement =>
  commands.reduce((current, command) => {
    const result = applyCommand(current, command, NOW);
    if (!result.ok) throw new Error(`Rejected ${command.type}`);
    return result.value;
  }, agreement);

const isRejected = (agreement: Agreement, command: AgreementCommand) =>
  !applyCommand(agreement, command, NOW).ok;

const pay: AgreementCommand = { type: 'payFee', method: 'spei' };
const signAs = (party: 'creator' | 'counterparty' | 'guarantor'): AgreementCommand => ({
  type: 'sign',
  party,
});

describe('reinforced agreement', () => {
  const accepted = run(
    draft(['officialId', 'promissoryNote', 'guarantor']),
    { type: 'send' },
    { type: 'accept' },
  );
  const ready = run(
    accepted,
    { type: 'submitEvidence', safeguard: 'officialId' },
    { type: 'verifyEvidence', safeguard: 'officialId' },
  );
  const invite: AgreementCommand = { type: 'inviteGuarantor' };

  it('verifies only evidence that was submitted', () => {
    expect(isRejected(accepted, { type: 'verifyEvidence', safeguard: 'officialId' })).toBe(true);
    expect(isRejected(accepted, { type: 'submitEvidence', safeguard: 'pledge' })).toBe(true);
    expect(isRejected(accepted, { type: 'confirmGuarantor' })).toBe(true);
  });

  it('enforces requirements, then payment, then signatures', () => {
    expect(isRejected(accepted, pay)).toBe(true);
    expect(isRejected(ready, signAs('creator'))).toBe(true);
    const paid = run(ready, pay);
    expect(isRejected(paid, pay)).toBe(true);
    expect(isRejected(ready, invite)).toBe(true);
    expect(isRejected(paid, signAs('creator'))).toBe(true);
    const signedByTwo = run(
      paid,
      invite,
      { type: 'confirmGuarantor' },
      signAs('creator'),
      signAs('counterparty'),
    );
    expect(isRejected(signedByTwo, { type: 'formalize' })).toBe(true);
    expect(run(signedByTwo, signAs('guarantor'), { type: 'formalize' }).status).toBe('formalized');
  });

  it('can be cancelled only before paying', () => {
    expect(run(ready, { type: 'cancel' }).status).toBe('cancelled');
    expect(isRejected(run(ready, pay), { type: 'cancel' })).toBe(true);
  });
});

describe('basic agreement', () => {
  const formalized = run(draft(), { type: 'send' }, { type: 'accept' }, { type: 'formalize' });

  it('needs no fee or signatures', () => expect(feeTotalCents(formalized)).toBe(0));

  it('registers installments in order until it is settled', () => {
    let agreement = run(formalized, { type: 'confirmDisbursement' }, { type: 'markLate' });
    expect(isRejected(agreement, { type: 'registerPayment', installmentNumber: 2 })).toBe(true);
    for (const { number } of agreement.quote.installments) {
      const payment = { type: 'registerPayment', installmentNumber: number } as const;
      agreement = run(agreement, payment);
      expect(isRejected(agreement, payment)).toBe(true);
      if (number === 1) expect(agreement.status).toBe('active');
    }
    expect(agreement.status).toBe('settled');
  });
});

describe('terms', () => {
  const terms = { counterpartyName: 'Carlos', quote: other.quote };

  it('changes a draft in place', () => {
    expect(run(draft(), { type: 'changeTerms', terms })).toMatchObject({
      status: 'draft',
      version: 1,
      revisions: [],
    });
  });

  it('keeps the previous version when resending after adjustments', () => {
    const revised = run(
      draft(['officialId']),
      { type: 'send' },
      { type: 'requestAdjustments' },
      { type: 'changeTerms', terms },
    );
    expect(revised).toMatchObject({
      status: 'sent',
      version: 2,
      counterpartyName: 'Carlos',
      safeguards: ['officialId'],
    });
    expect(revised.revisions).toMatchObject([{ version: 1, counterpartyName: 'Daniela' }]);
  });

  it('cannot change once sent, accepted or declined', () => {
    const sent = run(draft(), { type: 'send' });
    for (const agreement of [sent, run(sent, { type: 'accept' }), run(sent, { type: 'decline' })]) {
      expect(isRejected(agreement, { type: 'changeTerms', terms })).toBe(true);
    }
  });
});

it('calls an installment overdue after its date or once marked as late', () => {
  const active = run(
    draft(),
    { type: 'send' },
    { type: 'accept' },
    { type: 'formalize' },
    { type: 'confirmDisbursement' },
  );
  const dueDate = active.quote.installments[0]?.date ?? '';
  expect(isNextInstallmentOverdue(active, dueDate)).toBe(false);
  expect(isNextInstallmentOverdue(active, '2099-01-01')).toBe(true);
  expect(isNextInstallmentOverdue(run(active, { type: 'markLate' }), dueDate)).toBe(true);
});

it('is read only for the guarantor', () => {
  expect(isRejected({ ...draft(), role: 'guarantor' }, { type: 'send' })).toBe(true);
});

it('searches by name, counterparty and folio', () => {
  expect(matchesSearch(sample, 'COMPUTADORA')).toBe(true);
  expect(matchesSearch(sample, 'andrea')).toBe(true);
  expect(matchesSearch(sample, 'demo-00001')).toBe(true);
  expect(matchesSearch(sample, 'zzz')).toBe(false);
});

it.each([
  [500_000, 17_284],
  [500_001, 19_900],
  [1_000_000, 19_900],
  [2_500_000, 34_900],
  [5_000_000, 59_900],
  [10_000_000, 99_900],
  [15_000_000, 149_900],
  [20_000_000, 199_900],
  [30_000_000, 299_900],
])('charges the published fee for %i cents', (principal, total) => {
  const fee = formalizationFee(principal);
  expect(fee.totalCents).toBe(total);
  expect(fee.documentCents + fee.signatureCents + fee.vatCents).toBe(total);
});
