import { describe, expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { actorLabel } from './labels';
import { applyCommand, type AgreementCommand } from './lifecycle';
import { asCounterparty, fromCounterparty } from './participation';
import { noticesOf } from './notices';
import * as rules from './rules';
import type { Agreement } from './types';

const NOW = new Date('2026-12-28T18:00:00.000Z');
const [example] = buildExampleAgreements(NOW);
if (!example) throw new Error('Missing examples');

const base: Agreement = {
  ...example,
  role: 'lender',
  isInitiator: true,
  isExample: false,
  safeguards: [],
  status: 'active',
  progress: {
    ...example.progress,
    paidInstallments: 0,
    feePaidWith: null,
    submittedEvidence: [],
    verifiedEvidence: [],
  },
  events: [],
  updatedAt: NOW.toISOString(),
  responderName: 'Daniela Ficticia',
};
const run = (agreement: Agreement, command: AgreementCommand) =>
  applyCommand(agreement, command, NOW.toISOString());
const pay = { type: 'registerPayment', installmentNumber: 1 } as const;
const confirm = { type: 'confirmDisbursement' } as const;

/** Who asked for the loan confirmed the money, so a trust request takes installments. */
const received = { events: [{ type: 'confirmDisbursement', at: NOW.toISOString() }] };

describe('authority by role', () => {
  const invitedBorrower = asCounterparty(base);
  const invitedLender = asCounterparty({ ...base, role: 'borrower', ...received });

  it('lets only who lends register payments', () => {
    expect(run(base, pay).ok).toBe(true);
    expect(run(invitedLender, pay).ok).toBe(true);
    expect(run(invitedBorrower, pay).ok).toBe(false);
    expect(run({ ...base, role: 'borrower' }, pay).ok).toBe(false);
  });

  it('lets only who receives confirm the money', () => {
    const formalized: Agreement = { ...base, status: 'formalized' };
    expect(run(formalized, confirm).ok).toBe(false);
    expect(run(asCounterparty(formalized), confirm).ok).toBe(true);
  });

  it('keeps the demo aid while nobody real answered', () => {
    const alone = { ...base, responderName: undefined };
    expect(run({ ...alone, status: 'formalized' }, confirm).ok).toBe(true);
    expect(run({ ...alone, role: 'borrower', ...received }, pay).ok).toBe(true);
    expect(run({ ...alone, status: 'sent' }, { type: 'accept' }).ok).toBe(true);
  });

  it('keeps who started from answering once somebody real did', () => {
    expect(run({ ...base, status: 'sent' }, { type: 'accept' }).ok).toBe(false);
  });
});

describe('actor of each event', () => {
  const actorOf = (agreement: Agreement, command: AgreementCommand) => {
    const result = run(agreement, command);
    return result.ok ? result.value.events.at(-1)?.actor : 'refused';
  };

  it('is saved, also when the demo stands in for the other person', () => {
    expect(actorOf(base, pay)).toBe('creator');
    expect(actorOf(asCounterparty({ ...base, role: 'borrower', ...received }), pay)).toBe('counterparty');
    const alone = { ...base, responderName: undefined };
    expect(actorOf({ ...alone, role: 'borrower', ...received }, pay)).toBe('counterparty');
    expect(actorOf({ ...alone, status: 'formalized' }, confirm)).toBe('counterparty');
  });

  it('is never who started for what the other side does, in records without it', () => {
    const viewer = { ...base, role: 'borrower' as const };
    expect(actorLabel({ type: 'registerPayment', at: NOW.toISOString() }, viewer)).toBe(
      viewer.counterpartyName,
    );
  });
});

describe('a request whose money was not confirmed', () => {
  const request: Agreement = {
    ...base,
    role: 'borrower',
    progress: { ...base.progress, paidInstallments: 2 },
  };

  it('can be cancelled by who asked, even with installments registered', () => {
    expect(rules.canCancel(request)).toBe(true);
    expect(rules.canCancel({ ...request, status: 'late' })).toBe(true);
    expect(rules.canCancel({ ...request, role: 'lender' })).toBe(false);
    expect(rules.canCancel({ ...request, status: 'settled' })).toBe(false);
  });
});

describe('the guarantor before accepting', () => {
  const contact = { name: 'Persona Aval', whatsapp: '5500000001', email: 'aval@example.com' };
  const request: Agreement = {
    ...base,
    role: 'borrower',
    status: 'sent',
    safeguards: ['guarantor'],
    guarantorContact: contact,
    responderName: undefined,
  };

  it('is only a name for who was invited, and the record keeps the rest', () => {
    const view = asCounterparty(request);
    expect(view.guarantorContact).toEqual({ name: contact.name, whatsapp: '', email: '' });
    expect(fromCounterparty(request, view).guarantorContact).toEqual(contact);
    const accepted = { ...request, events: [{ type: 'accept', at: NOW.toISOString() }] };
    expect(asCounterparty(accepted).guarantorContact).toEqual(contact);
  });
});

describe('a new version', () => {
  it('is told to who was invited and had already answered', () => {
    const at = (minute: number) => `2026-12-28T18:0${minute}:00.000Z`;
    const events = [
      { type: 'changeTerms', at: at(0) },
      { type: 'requestAdjustments', at: at(1) },
      { type: 'changeTerms', at: at(2) },
    ];
    const invited = asCounterparty({ ...base, status: 'sent', updatedAt: at(2), events });
    expect(noticesOf([invited], '2026-12-28').map(({ kind, at: when }) => [kind, when])).toEqual([
      ['newVersion', at(2)],
    ]);
    expect(noticesOf([{ ...base, status: 'sent', updatedAt: at(2), events }], '2026-12-28')).toEqual([
      expect.objectContaining({ kind: 'adjustments' }),
    ]);
  });
});
