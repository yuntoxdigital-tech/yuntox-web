import { describe, expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { formalizationFee } from './formalization-fee';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { actorLabel, creatorRoleLabel, describeEvent, visibleEvents } from './labels';
import { canPayFee, canShare, feeTotalCents, isAwaitingCorrection, isNextInstallmentOverdue } from './rules';
import { asGuarantor, mergeGuarantor } from './participation';
import { matchesSearch } from './search';
import type { SafeguardId } from './safeguards';
import { agreementSchema, type Agreement } from './types';

const NOW = '2026-12-23T18:00:00.000Z';
const [sample, other] = buildExampleAgreements(new Date(NOW));
if (!sample || !other) throw new Error('Missing examples');
/** The examples started months ago, and only a schedule that has not started can be shared. */
const open = (quote: Agreement['quote']): Agreement['quote'] => ({
  ...quote,
  terms: { ...quote.terms, firstPaymentDate: '2027-01-23' },
});

const draft = (safeguards: SafeguardId[] = []): Agreement =>
  createDraft(
    'YTX-2026-00478',
    { role: 'lender', counterpartyName: 'Daniela', quote: open(sample.quote), safeguards },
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

/** The guarantor accepts and delivers, as itself. */
const withGuarantor = (agreement: Agreement) =>
  mergeGuarantor(
    agreement,
    run(
      asGuarantor(agreement),
      { type: 'acceptGuarantee', version: '0.1' },
      {
        type: 'submitGuarantorProof',
        file: { id: 'f', name: 'a.pdf', type: 'application/pdf', size: 1 },
        name: 'Persona Aval',
        email: 'aval@example.com',
      },
    ),
  );

const pay: AgreementCommand = { type: 'payFee', method: 'spei' };
const signAs = (party: 'creator' | 'counterparty' | 'guarantor'): AgreementCommand => ({
  type: 'sign',
  party,
});

describe('reinforced agreement', () => {
  const accepted = run(
    draft(['proofOfAddress', 'promissoryNote', 'guarantor']),
    { type: 'send' },
    { type: 'accept' },
  );
  const ready = run(accepted, { type: 'submitEvidence', safeguard: 'proofOfAddress' });
  const invite: AgreementCommand = {
    type: 'replaceGuarantor',
    guarantorContact: { name: 'Persona Aval', whatsapp: '5500000012', email: 'aval@example.com' },
  };

  it('takes only the evidence that was asked for', () => {
    expect(isRejected(accepted, { type: 'submitEvidence', safeguard: 'pledge' })).toBe(true);
    expect(isRejected(accepted, { type: 'acceptGuarantee', version: '0.1' })).toBe(true);
  });

  it('needs requirements and payment, in either order, then signatures', () => {
    // Payment does not wait for the documents.
    expect(isRejected(accepted, pay)).toBe(false);
    expect(isRejected(ready, signAs('creator'))).toBe(true);
    const paid = run(ready, pay);
    expect(isRejected(paid, pay)).toBe(true);
    expect(isRejected(ready, invite)).toBe(true);
    expect(isRejected(paid, signAs('creator'))).toBe(true);
    const signedByTwo = run(withGuarantor(run(paid, invite)), signAs('creator'), signAs('counterparty'));
    expect(isRejected(signedByTwo, { type: 'formalize' })).toBe(true);
    const signed = mergeGuarantor(signedByTwo, run(asGuarantor(signedByTwo), signAs('guarantor')));
    expect(run(signed, { type: 'formalize' }).status).toBe('formalized');
  });

  it('can be cancelled only before paying', () => {
    expect(run(ready, { type: 'cancel' }).status).toBe('cancelled');
    expect(isRejected(run(ready, pay), { type: 'cancel' })).toBe(true);
  });
});

describe('basic agreement', () => {
  // A trust agreement is active once accepted.
  const active = run(draft(), { type: 'send' }, { type: 'accept' });

  it('needs no fee, signatures or formalization', () => {
    expect(feeTotalCents(active)).toBe(0);
    expect(active.status).toBe('active');
    expect(isRejected(active, { type: 'formalize' })).toBe(true);
    expect(isRejected(active, { type: 'cancel' })).toBe(true);
  });

  it('confirms the delivery of one saved as formalized', () => {
    expect(run({ ...active, status: 'formalized' }, { type: 'confirmDisbursement' }).status).toBe('active');
  });

  it('registers installments in order until it is settled', () => {
    let agreement: Agreement = { ...active, status: 'late' };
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
  const terms = { counterpartyName: 'Carlos', quote: open(other.quote) };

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

  it('can be corrected while it is shared, even if nobody asked, and keeps the folio', () => {
    const protection = { safeguards: ['promissoryNote'] as SafeguardId[] };
    const revised = run(draft(['officialId']), { type: 'send' }, { type: 'changeTerms', terms, protection });
    expect(revised).toMatchObject({
      folio: 'YTX-2026-00478',
      status: 'sent',
      version: 2,
      safeguards: ['officialId', 'proofOfAddress', 'promissoryNote'],
      revisions: [{ version: 1, safeguards: ['officialId'] }],
    });
  });

  it('cannot change once accepted or declined, nor by the other person', () => {
    const sent = run(draft(), { type: 'send' });
    for (const agreement of [
      run(sent, { type: 'accept' }),
      run(sent, { type: 'decline' }),
      { ...sent, isInitiator: false },
    ]) {
      expect(isRejected(agreement, { type: 'changeTerms', terms })).toBe(true);
    }
    expect(isRejected({ ...sent, isInitiator: false }, { type: 'cancel' })).toBe(true);
    expect(isRejected({ ...draft(), isInitiator: false }, { type: 'send' })).toBe(true);
  });

  it('rejects a version without the name of the other person', () => {
    const sent = run(draft(), { type: 'send' });
    for (const counterpartyName of ['', '  ', 'A'])
      expect(isRejected(sent, { type: 'changeTerms', terms: { ...terms, counterpartyName } })).toBe(true);
  });

  it('keeps the adjustment comment until the next version', () => {
    const asked = run(draft(), { type: 'send' }, { type: 'requestAdjustments', comment: '  Otra fecha  ' });
    expect(asked.adjustmentComment).toBe('Otra fecha');
    expect(run(asked, { type: 'changeTerms', terms }).adjustmentComment).toBeUndefined();
    const sent = run(draft(), { type: 'send' });
    expect(isRejected(sent, { type: 'requestAdjustments', comment: 'x'.repeat(301) })).toBe(true);
  });

  it('saves the suggested name when none was written', () => {
    const unnamed = { ...open(sample.quote), terms: { ...open(sample.quote).terms, name: '  ' } };
    const created = createDraft(
      'YTX-1',
      { role: 'lender', counterpartyName: 'Daniela', quote: unnamed, safeguards: [] },
      NOW,
    );
    expect(created.quote.terms.name).toBe('Préstamo personal');
  });
});

describe('support data of a request', () => {
  const contact = { name: 'Persona Aval', whatsapp: '5500000001', email: 'aval@example.com' };
  const request: Agreement = { ...draft(), role: 'borrower' };

  it('is required from who asks for the loan, and not from who lends', () => {
    const chosen: AgreementCommand = { type: 'chooseSafeguards', safeguards: ['guarantor'] };
    expect(isRejected(request, chosen)).toBe(true);
    expect(run(request, { ...chosen, guarantorContact: contact }).guarantorContact).toEqual(contact);
    expect(run(draft(), chosen).safeguards).toContain('loanContract');
    expect(isRejected(request, { type: 'chooseSafeguards', safeguards: ['pledge'] })).toBe(true);
  });
});

it('requires knowing who started the agreement', () => {
  const { isInitiator, ...saved } = draft();
  expect(isInitiator).toBe(true);
  expect(agreementSchema.safeParse(saved).success).toBe(false);
});

it('gives the owner actions, cost and messages only to who started, in every status', () => {
  const sent = run(draft(['officialId', 'proofOfAddress', 'promissoryNote']), { type: 'send' });
  const asked = run(sent, { type: 'requestAdjustments' });
  const accepted = run(
    sent,
    { type: 'accept' },
    ...(['proofOfAddress'] as const).flatMap((safeguard): AgreementCommand[] => [
      { type: 'submitEvidence', safeguard },
    ]),
  );
  expect([canShare(draft()), canShare(sent), isAwaitingCorrection(asked), canPayFee(accepted)]).toEqual([
    true,
    true,
    true,
    true,
  ]);
  const other = (agreement: Agreement): Agreement => ({ ...agreement, isInitiator: false });
  expect([canShare(other(draft())), canShare(other(sent))]).toEqual([false, false]);
  expect(isAwaitingCorrection(other(asked))).toBe(false);
  expect(isRejected(other(accepted), pay)).toBe(true);
});

it('shows who was invited neither the payment nor texts written for the owner', () => {
  const paid = run(
    draft(['promissoryNote']),
    { type: 'send' },
    { type: 'accept' },
    pay,
    signAs('counterparty'),
  );
  const invited: Agreement = { ...paid, role: 'borrower', isInitiator: false };
  // The role printed is the one of who created it, whoever downloads it.
  expect([creatorRoleLabel(paid), creatorRoleLabel(invited)]).toEqual(['Prestamista', 'Prestamista']);
  expect(paid.events.map((event) => actorLabel(event, paid))).toEqual(['Tú', 'Daniela', 'Tú', 'Daniela']);
  expect(visibleEvents(paid).map(({ type }) => type)).toContain('payFee');
  expect(visibleEvents(invited).map((event) => describeEvent(event, invited))).toEqual([
    'Propuesta compartida',
    'Aceptaste la propuesta',
    'Firmaste el acuerdo',
  ]);
});

it('keeps the pledge of each version', () => {
  const pledge = { description: 'Motocicleta', valueCents: 100 };
  const request: Agreement = { ...draft(), role: 'borrower' };
  const sent = run(request, { type: 'chooseSafeguards', safeguards: ['pledge'], pledge }, { type: 'send' });
  const terms = { counterpartyName: 'Daniela', quote: sent.quote };
  const next = run(sent, { type: 'changeTerms', terms, protection: { safeguards: [] } });
  expect(next.revisions[0]).toMatchObject({ pledge });
  expect(agreementSchema.parse(next).revisions[0]).toMatchObject({ pledge });
});

it('calls an installment overdue only after its date, also when it was marked as late', () => {
  const active = run(draft(), { type: 'send' }, { type: 'accept' });
  const dueDate = active.quote.installments[0]?.date ?? '';
  expect(isNextInstallmentOverdue(active, dueDate)).toBe(false);
  expect(isNextInstallmentOverdue(active, '2099-01-01')).toBe(true);
  // Saved while lateness could still be marked by hand.
  const marked: Agreement = { ...active, status: 'late' };
  expect([marked.status, isNextInstallmentOverdue(marked, dueDate)]).toEqual(['late', false]);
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
  [500_000, 16_900],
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
