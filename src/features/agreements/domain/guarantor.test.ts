import { describe, expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { partyLabel } from './labels';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { asGuarantor, asParty, mergeGuarantor } from './participation';
import { guarantorStatus } from './requirements';
import * as rules from './rules';
import { situationOf, viewOf } from './stage';
import type { Agreement } from './types';

const terms = {
  name: 'Préstamo de prueba',
  principalCents: 1_000_000,
  interest: { method: 'fixed' as const, amountCents: 100_000 },
  frequency: 'monthly' as const,
  customDays: 0,
  installmentCount: 4,
  startDate: '2027-01-01',
  firstPaymentDate: '2027-02-01',
  lateFee: { kind: 'daily' as const, amountCents: 0 },
};
const quoted = calculateQuote(terms);
if (!quoted.ok) throw new Error(JSON.stringify(quoted.error));

const NOW = '2026-12-28T18:00:00.000Z';
const TODAY = '2026-12-28';
const contact = { name: 'Persona Aval', whatsapp: '5500000012', email: 'aval@example.com' };
const OTHER = { name: 'Otra Persona', whatsapp: '5500000013', email: 'otra@example.com' };
const proof = { id: 'f1', name: 'comprobante.pdf', type: 'application/pdf', size: 10 };

function run(agreement: Agreement, ...commands: AgreementCommand[]): Agreement {
  return commands.reduce((current, command) => {
    const result = applyCommand(current, command, NOW);
    if (!result.ok) throw new Error(`${command.type} rejected`);
    return result.value;
  }, agreement);
}
const refused = (agreement: Agreement, command: AgreementCommand, phones: string[] = []) =>
  !applyCommand(agreement, command, NOW, { partyPhones: phones }).ok;

/** A request: who started borrows, so it describes the guarantor before sharing. */
const sent = run(
  createDraft(
    'YTX-1',
    { role: 'borrower', counterpartyName: 'Daniela', quote: quoted.value, safeguards: [] },
    NOW,
  ),
  { type: 'chooseSafeguards', safeguards: ['guarantor'], guarantorContact: contact },
  { type: 'send' },
);
const accepted = run({ ...sent, initiatorName: 'Ana' }, { type: 'accept', name: 'Daniela' });
const paid = run(
  accepted,
  { type: 'submitEvidence', safeguard: 'proofOfAddress' },
  { type: 'payFee', method: 'card' },
);
const invited = asGuarantor(paid);
const acceptedByGuarantor = mergeGuarantor(paid, run(invited, { type: 'acceptGuarantee', version: '0.1' }));

describe('invitation', () => {
  it('exists only once both parties accepted and the service is paid', () => {
    for (const agreement of [sent, accepted]) {
      expect(agreement.progress.guarantor).toBe('pending');
      expect(agreement.progress.invitation).toBeUndefined();
    }
    expect(paid.progress).toMatchObject({ guarantor: 'invited', invitation: { sentOn: TODAY } });
    expect(paid.progress.invitation?.token).toHaveLength(22);
  });

  it('is managed by who borrows, and sending it again keeps the same link', () => {
    const again = run(paid, { type: 'resendGuarantorInvite' });
    expect(again.progress.invitation).toEqual(paid.progress.invitation);
    const lenderStarted = { ...paid, role: 'lender' as const, responderName: 'Daniela' };
    expect(refused(lenderStarted, { type: 'resendGuarantorInvite' })).toBe(true);
    expect(refused(asGuarantor(paid), { type: 'resendGuarantorInvite' })).toBe(true);
  });

  it('runs out after 30 days, and sending it again makes another link', () => {
    const old = {
      ...paid,
      progress: { ...paid.progress, invitation: { token: 'x'.repeat(22), sentOn: '2026-11-27' } },
    };
    expect(rules.isInvitationExpired(old, TODAY)).toBe(true);
    expect(situationOf(old, TODAY)).toBe('guarantorMissing');
    expect(refused(asGuarantor(old), { type: 'acceptGuarantee', version: '0.1' })).toBe(true);
    const renewed = run(old, { type: 'resendGuarantorInvite' });
    expect(renewed.progress.invitation?.token).not.toBe(old.progress.invitation.token);
  });
});

describe('what the guarantor answers', () => {
  it('only the guarantor accepts or declines, and nobody does it for them', () => {
    expect(refused(paid, { type: 'acceptGuarantee', version: '0.1' })).toBe(true);
    expect(refused(paid, { type: 'declineGuarantee' })).toBe(true);
    expect(acceptedByGuarantor.progress).toMatchObject({
      guarantor: 'accepted',
      guarantorResponse: { at: NOW, version: '0.1' },
    });
    expect(acceptedByGuarantor.events.at(-1)).toMatchObject({ type: 'acceptGuarantee', actor: 'guarantor' });
  });

  it('cannot change anything else of the agreement', () => {
    for (const command of [
      { type: 'cancel' },
      { type: 'payFee', method: 'card' },
      { type: 'registerPayment', installmentNumber: 1 },
      { type: 'sign', party: 'creator' },
      { type: 'formalize' },
    ] satisfies AgreementCommand[])
      expect(refused(invited, command)).toBe(true);
  });

  it('delivers the proof only after accepting, and then signs as the third person', () => {
    const delivery = {
      type: 'submitGuarantorProof',
      file: proof,
      name: 'Persona Aval Prueba',
      email: 'aval@example.com',
    } as const;
    expect(refused(invited, delivery)).toBe(true);
    expect(refused(acceptedByGuarantor, delivery)).toBe(true);
    const ready = mergeGuarantor(acceptedByGuarantor, run(asGuarantor(acceptedByGuarantor), delivery));
    expect(ready.progress.guarantor).toBe('confirmed');
    expect(ready.guarantorContact?.name).toBe('Persona Aval Prueba');
    expect(refused(asGuarantor(ready), { type: 'sign', party: 'counterparty' })).toBe(true);
    const signed = run(asGuarantor(ready), { type: 'sign', party: 'guarantor' });
    expect(signed.progress.signatures).toEqual(['guarantor']);
  });

  it('declines with a reason and the parties propose another, which voids the earlier link', () => {
    const declined = mergeGuarantor(paid, run(invited, { type: 'declineGuarantee', reason: 'info' }));
    expect(declined.progress).toMatchObject({ guarantor: 'declined', guarantorResponse: { reason: 'info' } });
    expect(viewOf(declined, TODAY).line).toContain('propón a otra persona');
    expect(refused(declined, { type: 'resendGuarantorInvite' })).toBe(true);
    expect(refused(declined, { type: 'replaceGuarantor', guarantorContact: contact })).toBe(true);
    expect(refused(declined, { type: 'replaceGuarantor', guarantorContact: OTHER }, ['5500000013'])).toBe(
      true,
    );
    const replaced = run(declined, { type: 'replaceGuarantor', guarantorContact: OTHER });
    expect(replaced.progress.guarantor).toBe('invited');
    expect(replaced.progress.guarantorResponse).toBeUndefined();
    expect(replaced.progress.invitation?.token).not.toBe(paid.progress.invitation?.token);
  });

  it('is not replaced while it can still answer', () => {
    expect(refused(paid, { type: 'replaceGuarantor', guarantorContact: OTHER })).toBe(true);
  });
});

describe('what each role reads', () => {
  const full: Agreement = {
    ...acceptedByGuarantor,
    safeguards: ['officialId', 'proofOfAddress', 'personalReferences', 'loanContract', 'guarantor'],
    progress: {
      ...acceptedByGuarantor.progress,
      submittedEvidence: ['proofOfAddress'],
      files: [{ ...proof, safeguard: 'proofOfAddress' }],
      references: [{ name: 'Referencia', relation: 'Amistad', whatsapp: '5500000099' }],
      guarantorProof: proof,
    },
    pledge: { description: 'Motocicleta', valueCents: 100 },
  };

  it('gives the guarantor no document, reference or pledge of the parties', () => {
    const view = asGuarantor(full);
    expect(view).toMatchObject({
      role: 'guarantor',
      isInitiator: false,
      counterpartyName: 'Ana',
      lenderName: 'Daniela',
    });
    expect(view.progress.files).toBeUndefined();
    expect(view.progress.references).toBeUndefined();
    expect(view.pledge).toBeUndefined();
    expect(view.revisions).toEqual([]);
    expect(view.events.map(({ type }) => type)).not.toContain('payFee');
    expect(view.progress.guarantorProof).toBeDefined();
  });

  it('names both parties to the guarantor, whoever started', () => {
    const view = asGuarantor(full);
    expect([partyLabel('creator', view), partyLabel('counterparty', view)]).toEqual(['Ana', 'Daniela']);
  });

  it('gives the parties no proof of the guarantor, and the link only to who borrows', () => {
    expect(asParty(full).progress.guarantorProof).toBeUndefined();
    expect(asParty(full).progress.invitation).toBeDefined();
    const lender = { ...full, role: 'lender' as const, responderName: 'Daniela' };
    expect(asParty(lender).progress.invitation).toBeUndefined();
  });

  it('tells the three that the signature of the guarantor is awaited', () => {
    const viewers = [paid, { ...paid, role: 'lender' as const, isInitiator: false }];
    for (const viewer of viewers)
      expect(viewOf(viewer, TODAY)).toMatchObject({ label: 'Aceptado', line: 'Esperando firma del aval' });
    expect(viewOf(invited, TODAY).line).toBe('Te toca aceptar participar como aval');
    expect(viewOf(asGuarantor(acceptedByGuarantor), TODAY).line).toBe('Te toca completar tus datos');
  });
});

it('reads as pending, not captured, while nobody wrote the data of the guarantor', () => {
  const contact = { name: 'Persona Aval', whatsapp: '5512345678', email: 'aval@example.com' };
  const asked = { ...paid, progress: { ...paid.progress, guarantor: 'pending' as const } };
  expect(guarantorStatus({ ...asked, guarantorContact: undefined })).toBe('Pendiente');
  expect(guarantorStatus({ ...asked, guarantorContact: contact })).toBe('Capturado');
});
