import { documentStatus } from './requirements';
import { describe, expect, it } from 'vitest';
import { calculateQuote, type LoanTerms } from '@/shared/domain/loan';
import { formalizationFee } from './formalization-fee';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { noticesOf } from './notices';
import { paymentStateOf } from './payment';
import {
  canCancel,
  canPayFee,
  canReviewDocuments,
  canSubmitDocuments,
  isDocumentsComplete,
  paymentDueOn,
  requiredEvidence,
  withExpiry,
} from './rules';
import type { SafeguardId } from './safeguards';
import type { Agreement } from './types';

const NOW = '2026-12-01T18:00:00.000Z';
const TERMS: LoanTerms = {
  name: 'Préstamo',
  principalCents: 1_000_000,
  installmentCount: 4,
  frequency: 'monthly',
  customDays: 15,
  startDate: '2026-12-01',
  firstPaymentDate: '2027-01-01',
  interest: { method: 'fixed', amountCents: 0 },
  lateFee: { kind: 'daily', amountCents: 0 },
};

function quote() {
  const result = calculateQuote(TERMS);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

const draft = (safeguards: SafeguardId[]) =>
  createDraft('YTX-1', { role: 'lender', counterpartyName: 'Daniela', quote: quote(), safeguards }, NOW);

const run = (agreement: Agreement, ...commands: AgreementCommand[]) =>
  commands.reduce((current, command) => {
    const result = applyCommand(current, command, NOW);
    if (!result.ok) throw new Error(`Rejected ${command.type}`);
    return result.value;
  }, agreement);

const rejects = (agreement: Agreement, command: AgreementCommand, at = NOW) =>
  !applyCommand(agreement, command, at).ok;

const asBorrower = (agreement: Agreement): Agreement => ({
  ...agreement,
  role: 'borrower',
  isInitiator: false,
});
const asLender = (agreement: Agreement): Agreement => ({ ...agreement, role: 'lender', isInitiator: true });

const REINFORCED: SafeguardId[] = ['officialId', 'proofOfAddress', 'personalReferences', 'loanContract'];
const references = [
  { name: 'Persona Uno', relation: 'Familiar', whatsapp: '5500000001' },
  { name: 'Persona Dos', relation: 'Trabajo', whatsapp: '5500000002' },
];
const address: AgreementCommand = { type: 'submitEvidence', safeguard: 'proofOfAddress' };
const contacts: AgreementCommand = { type: 'submitEvidence', safeguard: 'personalReferences', references };
const card: AgreementCommand = { type: 'payFee', method: 'card' };
const accepted = run(draft(REINFORCED), { type: 'send' }, { type: 'accept', name: 'Daniela' });

describe('documents', () => {
  it('asks for no identification file when DIGID verifies it', () => {
    expect(requiredEvidence(accepted)).toEqual(['proofOfAddress', 'personalReferences']);
    expect(requiredEvidence(draft(['officialId']))).toEqual(['officialId']);
  });

  it('lets only the borrower deliver and only the lender review', () => {
    const borrower = asBorrower(accepted);
    expect([canSubmitDocuments(borrower), canReviewDocuments(borrower)]).toEqual([true, false]);
    expect([canSubmitDocuments(accepted), canReviewDocuments(accepted)]).toEqual([false, true]);
    expect(rejects(accepted, address)).toBe(true);
    const uploaded = run(borrower, address);
    expect(canReviewDocuments(uploaded)).toBe(false);
  });

  it('gives the guarantor nothing', () => {
    const guarantor: Agreement = { ...accepted, role: 'guarantor', isInitiator: false };
    expect([canSubmitDocuments(guarantor), canReviewDocuments(guarantor)]).toEqual([false, false]);
  });

  it('rejects with a reason of up to 200 characters and takes it again', () => {
    const uploaded = asLender(run(asBorrower(accepted), address));
    const reject = (reason: string): AgreementCommand => ({
      type: 'rejectEvidence',
      safeguard: 'proofOfAddress',
      reason,
    });
    expect(rejects(uploaded, reject('  '))).toBe(true);
    expect(rejects(uploaded, reject('a'.repeat(201)))).toBe(true);
    const rejected = run(uploaded, reject('a'.repeat(200)));
    expect(rejected.progress.submittedEvidence).toEqual([]);
    expect(rejected.progress.rejections).toEqual([{ safeguard: 'proofOfAddress', reason: 'a'.repeat(200) }]);
    const again = run(asBorrower(rejected), address);
    expect(again.progress.rejections).toEqual([]);
    expect(again.progress.submittedEvidence).toEqual(['proofOfAddress']);
  });

  it('reads as delivered, and can still be rejected, what was approved before approvals were dropped', () => {
    const uploaded = run(asBorrower(accepted), address);
    const old: Agreement = {
      ...uploaded,
      progress: { ...uploaded.progress, submittedEvidence: [], verifiedEvidence: ['proofOfAddress'] },
    };
    expect(documentStatus(old, 'proofOfAddress')).toBe('uploaded');
    const rejected = run(asLender(old), {
      type: 'rejectEvidence',
      safeguard: 'proofOfAddress',
      reason: 'Ilegible',
    });
    expect(documentStatus(rejected, 'proofOfAddress')).toBe('rejected');
  });

  it('takes two references and is complete once everything is delivered', () => {
    const borrower = asBorrower(accepted);
    expect(rejects(borrower, { type: 'submitEvidence', safeguard: 'personalReferences' })).toBe(true);
    const done = run(borrower, address, contacts);
    expect(isDocumentsComplete(done)).toBe(true);
    expect(done.events.filter(({ type }) => type === 'documentsComplete')).toHaveLength(1);
  });

  it('tells each person only what the other one did', () => {
    const done = run(asBorrower(accepted), address, contacts);
    const kinds = (view: Agreement) => noticesOf([view], '2026-12-01').map(({ kind }) => kind);
    expect(kinds(asLender(done))).toEqual(expect.arrayContaining(['uploaded', 'complete']));
    expect(kinds(done)).not.toContain('uploaded');
    const rejected = run(asLender(done), {
      type: 'rejectEvidence',
      safeguard: 'proofOfAddress',
      reason: 'Ilegible',
    });
    const [notice] = noticesOf([asBorrower(rejected)], '2026-12-01').filter(
      ({ kind }) => kind === 'rejected',
    );
    expect(notice?.detail).toBe('Ilegible');
  });
});

describe('payment and documents in any order', () => {
  it('pays before any document and signs only with both', () => {
    const paid = run(accepted, card);
    expect(rejects(paid, { type: 'sign', party: 'creator' })).toBe(true);
    const complete = run(asBorrower(paid), address, contacts);
    // Delivered and not rejected is enough; nobody has to approve it first.
    run(asLender(complete), { type: 'sign', party: 'creator' });
    expect(
      rejects(asLender(run(asBorrower(accepted), address, contacts)), { type: 'sign', party: 'creator' }),
    ).toBe(true);
  });

  it('cannot be paid twice, by anybody else or while it is processing', () => {
    expect(rejects(run(accepted, card), card)).toBe(true);
    expect(rejects(asBorrower(accepted), card)).toBe(true);
    const processing = run(accepted, { type: 'startPayment' });
    expect([canPayFee(processing), canCancel(processing)]).toEqual([false, false]);
    expect(rejects(processing, { type: 'startPayment' })).toBe(true);
  });
});

describe('15 days to pay', () => {
  it('pays the whole day 15 and is cancelled when day 16 starts', () => {
    expect(paymentDueOn(accepted)).toBe('2026-12-16');
    expect(withExpiry(accepted, '2026-12-16').status).toBe('accepted');
    const closed = withExpiry(accepted, '2026-12-17');
    expect(closed).toMatchObject({ status: 'cancelled', closingReason: 'unpaid' });
    expect(closed.updatedAt).toBe('2026-12-17T06:00:00.000Z');
    expect(rejects(accepted, card, '2026-12-17T06:00:00.000Z')).toBe(true);
    expect(rejects(accepted, card, '2026-12-17T05:59:00.000Z')).toBe(false);
  });

  it('counts from the acceptance, not from the last upload', () => {
    const later = applyCommand(asBorrower(accepted), address, '2026-12-10T18:00:00.000Z');
    expect(later.ok && paymentDueOn(later.value)).toBe('2026-12-16');
  });

  it('closes on the same day what was paid and never had documents to sign', () => {
    const paid = run(accepted, card);
    expect(withExpiry(paid, '2026-12-16')).toBe(paid);
    expect(withExpiry(paid, '2026-12-17')).toMatchObject({ status: 'cancelled', closingReason: 'unpaid' });
  });

  it('does not close what has no fee', () => {
    const free = run(draft(['officialId']), { type: 'send' }, { type: 'accept' });
    expect(withExpiry(free, '2027-06-01')).toBe(free);
  });

  it('tells both people', () => {
    for (const view of [accepted, asBorrower(accepted)])
      expect(noticesOf([view], '2026-12-20').map(({ kind }) => kind)).toContain('unpaid');
  });
});

describe('state of the payment link', () => {
  it.each([
    ['invalid', undefined],
    ['invalid', draft(REINFORCED)],
    ['pending', accepted],
    ['processing', run(accepted, { type: 'startPayment' })],
    ['paid', run(accepted, card)],
    ['cancelled', run(accepted, { type: 'cancel' })],
  ] as const)('%s', (state, agreement) => {
    expect(paymentStateOf(agreement, '2026-12-02')).toBe(state);
  });

  it('expires', () => {
    expect(paymentStateOf(accepted, '2026-12-17')).toBe('expired');
  });
});

describe('fee', () => {
  it.each([
    [500_000, { signatureCents: 4_669, vatCents: 2_331, totalCents: 16_900 }],
    [1_000_000, { signatureCents: 7_255, vatCents: 2_745, totalCents: 19_900 }],
    [2_500_000, { signatureCents: 20_186, vatCents: 4_814, totalCents: 34_900 }],
    [5_000_000, { signatureCents: 41_738, vatCents: 8_262, totalCents: 59_900 }],
    [10_000_000, { signatureCents: 76_221, vatCents: 13_779, totalCents: 99_900 }],
    [15_000_000, { signatureCents: 119_324, vatCents: 20_676, totalCents: 149_900 }],
    [20_000_000, { signatureCents: 162_428, vatCents: 27_572, totalCents: 199_900 }],
    [30_000_000, { signatureCents: 248_634, vatCents: 41_366, totalCents: 299_900 }],
  ])('up to %i', (principal, amounts) => {
    expect(formalizationFee(principal)).toEqual({ documentCents: 9_900, ...amounts });
  });
});
