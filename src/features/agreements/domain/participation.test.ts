import { describe, expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { asCounterparty, fromCounterparty } from './participation';
import { canCancel, canEditTerms, canShare } from './rules';
import type { SafeguardId } from './safeguards';
import type { Agreement } from './types';

const NOW = '2026-12-28T18:00:00.000Z';
const [sample] = buildExampleAgreements(new Date(NOW));
if (!sample) throw new Error('Missing examples');
/** The examples started months ago, and only a schedule that has not started can be shared. */
const quote = { ...sample.quote, terms: { ...sample.quote.terms, firstPaymentDate: '2027-01-23' } };

const run = (agreement: Agreement, command: AgreementCommand): Agreement => {
  const result = applyCommand(agreement, command, NOW);
  if (!result.ok) throw new Error(command.type);
  return result.value;
};
const sent = (safeguards: SafeguardId[] = []) =>
  run(
    createDraft('YTX-2026-00478', { role: 'lender', counterpartyName: 'Daniela', quote, safeguards }, NOW),
    { type: 'send' },
  );

const CONTACT = { name: 'Persona Aval', whatsapp: '5500000001', email: 'aval@example.com' };

describe('the other party', () => {
  it('sees the opposite role and cannot edit, share or cancel', () => {
    const view = asCounterparty(sent());
    expect(view).toMatchObject({ role: 'borrower', isInitiator: false });
    expect([canEditTerms(view), canShare(view), canCancel(view)]).toEqual([false, false, false]);
  });

  it('answers on the shared record, which stays with the role of who started it', () => {
    const record = sent();
    const answered = fromCounterparty(
      record,
      run(asCounterparty(record), { type: 'accept', name: ' Daniela García ' }),
    );
    expect(answered).toMatchObject({
      role: 'lender',
      isInitiator: true,
      status: 'active',
      responderName: 'Daniela García',
    });
  });

  it('has to describe the guarantor it was asked for when it borrows', () => {
    const view = asCounterparty(sent(['loanContract', 'guarantor']));
    expect(applyCommand(view, { type: 'accept' }, NOW).ok).toBe(false);
    expect(run(view, { type: 'accept', guarantorContact: CONTACT }).guarantorContact).toEqual(CONTACT);
  });

  it('lets who started cancel a trust agreement that somebody answered, until a payment is registered', () => {
    const record = sent();
    const answered = fromCounterparty(record, run(asCounterparty(record), { type: 'accept', name: 'X Y' }));
    expect(canCancel(answered)).toBe(true);
    expect(canCancel(run(record, { type: 'accept' }))).toBe(false);
    expect(canCancel(run(answered, { type: 'registerPayment', installmentNumber: 1 }))).toBe(false);
  });
});
