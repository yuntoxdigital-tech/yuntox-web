import { describe, expect, it } from 'vitest';
import { addDays } from '@/shared/lib/dates';
import { buildExampleAgreements } from '../data/example-agreements';
import { filterNotices, groupByDay, noticesOf, noticeText, type Notice } from './notices';
import type { Agreement } from './types';

const [sample] = buildExampleAgreements(new Date('2026-12-28T18:00:00.000Z'));
if (!sample) throw new Error('Missing examples');

const agreement = (changes: Partial<Agreement>): Agreement => ({
  ...sample,
  role: 'lender',
  isInitiator: true,
  isExample: false,
  status: 'sent',
  updatedAt: '2026-12-01T18:00:00.000Z',
  events: [],
  ...changes,
});
const kinds = (value: Agreement, today = '2026-12-02') => noticesOf([value], today).map(({ kind }) => kind);
const event = (type: string) => ({ type, at: '2026-12-02T18:00:00.000Z' });

describe('notices', () => {
  it('tells an answer to who started it, never to who gave it', () => {
    const answered = agreement({ status: 'active', events: [event('accept')] });
    expect(kinds(answered)).toEqual(['accepted']);
    expect(kinds({ ...answered, isInitiator: false, role: 'borrower' })).toEqual([]);
  });

  it('tells a cancellation to the other party only', () => {
    const cancelled = agreement({ status: 'cancelled', events: [event('cancel')] });
    expect(kinds(cancelled)).toEqual([]);
    expect(kinds({ ...cancelled, isInitiator: false, role: 'borrower' })).toEqual(['cancelled']);
  });

  it('warns three days before the last day and then says it expired', () => {
    // Sent on December 1st: the last day to answer is December 31st.
    expect(kinds(agreement({}), '2026-12-27')).toEqual([]);
    expect(kinds(agreement({}), '2026-12-28')).toEqual(['expiring']);
    expect(kinds(agreement({}), '2026-12-31')).toEqual(['expiring']);
    expect(kinds(agreement({}), '2027-01-01')).toEqual(['expired']);
    expect(kinds(agreement({ isInitiator: false }), '2027-01-01')).toEqual([]);
  });

  it('gives the same id to the same fact and says nothing about guarantors or examples', () => {
    const value = agreement({});
    expect(noticesOf([value], '2026-12-28')[0]?.id).toBe(noticesOf([value], '2026-12-30')[0]?.id);
    expect(kinds(agreement({ role: 'guarantor' }), '2026-12-28')).toEqual([]);
    expect(kinds(agreement({ isExample: true }), '2026-12-28')).toEqual([]);
  });

  it('names the other person by role and keeps reminders out of the agreement filter', () => {
    expect(noticeText({ kind: 'accepted', noun: 'solicitud', otherRole: 'lender' }).body).toBe(
      'El prestamista aceptó tu propuesta. 😃 Ingresa y continúa con el proceso.',
    );
    const list = [
      { id: 'a', kind: 'expiring', isRead: false, at: '2026-12-28T18:00:00.000Z' },
      { id: 'b', kind: 'accepted', isRead: true, at: '2026-12-27T18:00:00.000Z' },
    ] as Notice[];
    expect(filterNotices(list, 'unread').map(({ id }) => id)).toEqual(['a']);
    expect(filterNotices(list, 'agreements').map(({ id }) => id)).toEqual(['b']);
    expect(groupByDay(list, '2026-12-28').map(([day]) => day)).toEqual(['today', 'yesterday']);
  });
});

describe('notices of each event', () => {
  const accept = event('accept');
  const paid = { type: 'payFee', at: '2026-12-03T18:00:00.000Z', subject: 'card' };
  const [first] = sample.quote.installments;

  // An overdue installment is told to both parties, once for each installment.
  it('tells both parties about a late payment', () => {
    if (!first) throw new Error('Missing installment');
    const running = agreement({ status: 'active', progress: { ...sample.progress, paidInstallments: 0 } });
    const later = addDays(first.date, 1);
    for (const role of ['lender', 'borrower'] as const)
      expect(kinds({ ...running, role }, later)).toContain('late');
    expect(kinds(running, first.date)).not.toContain('late');
    expect(kinds({ ...running, role: 'guarantor' }, later)).not.toContain('late');
  });

  it('asks the lender to review the guarantor the borrower described when accepting', () => {
    const accepted = agreement({
      status: 'accepted',
      safeguards: ['loanContract', 'guarantor'],
      guarantorContact: { name: 'Persona Aval', whatsapp: '5500000001', email: 'aval@example.com' },
      responderName: 'Daniela',
      events: [accept],
    });
    expect(kinds(accepted)).toContain('reviewGuarantor');
    expect(kinds({ ...accepted, role: 'borrower', isInitiator: false })).not.toContain('reviewGuarantor');
    expect(kinds({ ...accepted, responderName: undefined })).not.toContain('reviewGuarantor');
  });

  // Paid with documents pending.
  it('tells the borrower which documents are missing after the payment, without naming it', () => {
    const waiting = agreement({
      role: 'borrower',
      isInitiator: false,
      status: 'accepted',
      safeguards: ['proofOfAddress', 'promissoryNote'],
      progress: { ...sample.progress, submittedEvidence: [], verifiedEvidence: [], feePaidWith: 'card' },
      events: [accept, paid],
    });
    const notice = noticesOf([waiting], '2026-12-04').find(({ kind }) => kind === 'missingDocuments');
    if (!notice) throw new Error('Missing notice');
    expect(noticeText(notice).body).toBe(
      'Faltan documentos para generar el pagaré. Súbelos para continuar. Falta: Comprobante de domicilio.',
    );
    expect(noticeText(notice).body).not.toMatch(/pago|\$/i);
    expect(kinds({ ...waiting, role: 'lender' }, '2026-12-04')).not.toContain('missingDocuments');
  });

  // Both parties are told.
  it('tells both parties that the documentation is complete', () => {
    const complete = agreement({
      status: 'accepted',
      safeguards: ['proofOfAddress'],
      responderName: 'Daniela',
      progress: { ...sample.progress, submittedEvidence: ['proofOfAddress'], verifiedEvidence: [] },
      events: [event('documentsComplete')],
    });
    for (const role of ['lender', 'borrower'] as const)
      expect(kinds({ ...complete, role })).toContain('complete');
  });

  it('keeps payments under their own filter', () => {
    const list = (['paid', 'late', 'accepted'] as const).map((kind) => ({ kind, isRead: false }) as Notice);
    expect(filterNotices(list, 'payments').map(({ kind }) => kind)).toEqual(['paid', 'late']);
    expect(filterNotices(list, 'agreements').map(({ kind }) => kind)).toEqual(['accepted']);
  });

  it('uses the agreed texts', () => {
    const text = (kind: Notice['kind']) => noticeText({ kind, noun: 'solicitud', otherRole: 'lender' });
    expect(text('declined')).toEqual({
      title: 'Solicitud no aceptada',
      body: 'La propuesta de tu acuerdo no fue aceptada. No te preocupes, puedes generar una nueva.',
    });
    expect(text('accepted').body).toBe(
      'El prestamista aceptó tu propuesta. 😃 Ingresa y continúa con el proceso.',
    );
    expect(text('expired').title).toBe('Solicitud cancelada');
    expect(text('unpaid').title).toBe('Solicitud cancelada');
  });
});

it('names the guarantor of the borrower to who lends, never as its own', () => {
  const read = (otherRole: 'lender' | 'borrower') =>
    noticeText({ kind: 'guarantorAccepted', noun: 'propuesta', otherRole }).title;
  expect(read('borrower')).toBe('El aval del prestatario aceptó');
  expect(read('lender')).toBe('Tu aval aceptó');
});
