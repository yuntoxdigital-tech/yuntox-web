import { describe, expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { noticesOf } from './notices';
import { asCounterparty, asGuarantor, mergeGuarantor } from './participation';
import * as rules from './rules';
import { situationOf } from './stage';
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

const NOW = '2026-12-28T18:00:00.000Z';
const TODAY = '2026-12-28';
const contact = { name: 'Persona Aval', whatsapp: '5500000012', email: 'aval@example.com' };
const PARTIES = ['5500000000', '5500000011'];
const PROOF: AgreementCommand = {
  type: 'submitGuarantorProof',
  file: { id: 'f', name: 'a.pdf', type: 'application/pdf', size: 1 },
  name: contact.name,
  email: contact.email,
};

function run(agreement: Agreement, ...commands: AgreementCommand[]): Agreement {
  return commands.reduce((current, command) => {
    const result = applyCommand(current, command, NOW);
    if (!result.ok) throw new Error(`${command.type} rejected`);
    return result.value;
  }, agreement);
}
const asAval = (agreement: Agreement, ...commands: AgreementCommand[]) =>
  mergeGuarantor(agreement, run(asGuarantor(agreement), ...commands));
const errorOf = (agreement: Agreement, command: AgreementCommand) => {
  const result = applyCommand(agreement, command, NOW, { partyPhones: PARTIES });
  return result.ok ? null : result.error;
};
const kinds = (agreement: Agreement) => noticesOf([agreement], TODAY).map(({ kind }) => kind);

const draft = (role: 'lender' | 'borrower') =>
  createDraft('YTX-1', { role, counterpartyName: 'Daniela', quote: quoted.value, safeguards: [] }, NOW);
const own = { ...contact, whatsapp: PARTIES[0] as string };
const request = run(
  draft('borrower'),
  { type: 'chooseSafeguards', safeguards: ['guarantor'], guarantorContact: contact },
  { type: 'send' },
);
const accepted = run({ ...request, initiatorName: 'Ana' }, { type: 'accept', name: 'Daniela' });
const paid = run(
  accepted,
  { type: 'submitEvidence', safeguard: 'proofOfAddress' },
  { type: 'payFee', method: 'card' },
);
const ready = asAval(paid, { type: 'acceptGuarantee', version: '0.1' }, PROOF);
const prepared = () => run(ready, { type: 'prepareDocuments', document: 'doc-1' });

describe('1. no party is its own guarantor', () => {
  it('is checked on every command that carries the contact', () => {
    const lending = run(draft('lender'), { type: 'chooseSafeguards', safeguards: ['guarantor'] });
    const offer = run(lending, { type: 'send' });
    expect(errorOf(offer, { type: 'accept', guarantorContact: own })).toBe('partyPhone');
    const borrowing = draft('borrower');
    const chosen = { safeguards: ['guarantor' as const], guarantorContact: own };
    expect(errorOf(borrowing, { type: 'chooseSafeguards', ...chosen })).toBe('partyPhone');
    expect(errorOf(borrowing, { type: 'changeTerms', terms: borrowing, protection: chosen })).toBe(
      'partyPhone',
    );
  });

  it('compares what is saved too, even when the view hides it', () => {
    const saved = { ...request, guarantorContact: own };
    const view = asCounterparty(saved);
    expect(view.guarantorContact?.whatsapp).toBe('');
    const result = applyCommand(view, { type: 'accept' }, NOW, { partyPhones: PARTIES, stored: saved });
    expect(result).toEqual({ ok: false, error: 'partyPhone' });
  });
});

describe('2. signatures belong to their document', () => {
  it('stop counting when it ends, and everybody signs the next one', () => {
    const signed = run(prepared(), { type: 'sign', party: 'creator' });
    const voided = run(signed, { type: 'voidDocuments' });
    expect(voided.progress).toMatchObject({ signatures: [] });
    expect(voided.progress.document).toBeUndefined();
    const again = run(voided, { type: 'prepareDocuments', document: 'doc-2' });
    for (const party of rules.requiredSignatures(again)) expect(rules.canSign(again, party)).toBe(true);
  });

  it('are dated by the provider only between the preparation and now', () => {
    const later = '2099-01-01T00:00:00.000Z';
    const signedOn = (signedAt?: string) =>
      run(prepared(), { type: 'sign', party: 'creator', signedAt }).events.at(-1)?.signedAt;
    expect(signedOn(NOW)).toBe(NOW);
    expect(signedOn(new Date(Date.parse(NOW) - 60_000).toISOString())).toBeUndefined();
    expect(signedOn(later)).toBeUndefined();
    expect(signedOn()).toBeUndefined();
  });

  it('are dropped by another document, and the guarantor can record both steps', () => {
    const signed = run(prepared(), { type: 'sign', party: 'creator' });
    const other = asAval(signed, { type: 'prepareDocuments', document: 'doc-2' });
    expect(other.progress).toMatchObject({ document: 'doc-2', signatures: [] });
  });
});

describe('3. a guarantor that signed and withdrew its authorization', () => {
  it('delivers its proof again and the agreement goes on', () => {
    const signed = asAval(prepared(), { type: 'sign', party: 'guarantor' });
    const withdrawn = asAval(signed, { type: 'withdrawGuarantorProof' });
    expect(rules.canSubmitGuarantorProof(asGuarantor(withdrawn))).toBe(true);
    const back = asAval(withdrawn, PROOF);
    expect(back.progress).toMatchObject({ guarantor: 'confirmed', signatures: ['guarantor'] });
    const done = run(
      back,
      { type: 'sign', party: 'creator' },
      { type: 'sign', party: 'counterparty' },
      { type: 'formalize' },
    );
    expect(done.status).toBe('formalized');
  });
});

describe('4. agreements saved before the invitation had a link', () => {
  it.each(['invited', 'pending'] as const)('creates it when resent, saved as %s', (guarantor) => {
    const old = { ...paid, progress: { ...paid.progress, invitation: undefined, guarantor } };
    const resent = run(old, { type: 'resendGuarantorInvite' });
    expect(resent.progress).toMatchObject({ guarantor: 'invited', invitation: { sentOn: TODAY } });
  });
});

describe('12. notices and states of the signature', () => {
  it('nobody is told to sign before the document exists', () => {
    expect(situationOf(ready, TODAY)).not.toBe('yourSignature');
    expect(kinds(ready)).not.toContain('yourTurn');
    expect(kinds(asGuarantor(ready))).not.toContain('guarantorTurn');
  });

  it('tells each person when it is ready, when it is formalized and who lent about the money', () => {
    const lender = asCounterparty(prepared());
    expect(situationOf(prepared(), TODAY)).toBe('yourSignature');
    expect(kinds(prepared())).toContain('yourTurn');
    expect(kinds({ ...lender, responderName: 'Daniela' })).toContain('yourTurn');
    expect(kinds(asGuarantor(prepared()))).toContain('guarantorTurn');

    const formalized = run(
      prepared(),
      { type: 'sign', party: 'creator' },
      { type: 'sign', party: 'counterparty' },
      { type: 'sign', party: 'guarantor' },
      { type: 'formalize' },
    );
    const answered = { ...formalized, responderName: 'Daniela' };
    for (const view of [answered, asCounterparty(answered), asGuarantor(answered)])
      expect(kinds(view)).toContain('formalized');
    const active = run(answered, { type: 'confirmDisbursement' });
    expect(kinds(asCounterparty(active))).toContain('moneyReceived');
    expect(kinds(active)).not.toContain('moneyReceived');
  });
});

describe('13. an invitation that ran out', () => {
  it('reads the same everywhere', async () => {
    const { requirementsOf } = await import('./requirements');
    const old = {
      ...paid,
      progress: { ...paid.progress, invitation: { token: 'x'.repeat(22), sentOn: '2026-11-01' } },
    };
    expect(requirementsOf(old).find(({ id }) => id === 'guarantor')?.status).toBe('Vencida');
  });
});
