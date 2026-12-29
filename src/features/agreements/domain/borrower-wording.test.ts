import { describe, expect, it } from 'vitest';
import { describeEvent } from './labels';
import { stageView, type Situation } from './stage-table';

const SITUATIONS: Situation[] = [
  'draft',
  'sent',
  'adjustments',
  'documents',
  'payment',
  'guarantor',
  'yourSignature',
  'theirSignature',
  'guarantorSignature',
  'formalize',
  'formalized',
  'active',
  'late',
  'settled',
  'declined',
  'cancelled',
  'expired',
  'unpaid',
];

const EVENTS = ['send', 'accept', 'requestAdjustments', 'decline', 'cancel', 'changeTerms'] as const;

/** The same request for a loan, seen by who made it and by who was asked. */
const BORROWER_STARTED = [
  { role: 'borrower', isInitiator: true, counterpartyName: 'Daniela' },
  { role: 'lender', isInitiator: false, counterpartyName: 'Daniela' },
] as const;

const LENDER_STARTED = [
  { role: 'lender', isInitiator: true, counterpartyName: 'Daniela' },
  { role: 'borrower', isInitiator: false, counterpartyName: 'Daniela' },
] as const;

const textsOf = (viewer: (typeof BORROWER_STARTED | typeof LENDER_STARTED)[number]) => [
  ...SITUATIONS.flatMap((situation) => {
    const { line, guidance } = stageView(situation, viewer);
    return [line, guidance];
  }),
  ...EVENTS.map((type) => describeEvent({ type, at: '2026-12-28T18:00:00.000Z' }, viewer)),
];

describe('the word for what was shared', () => {
  it.each(BORROWER_STARTED)('is a request when the loan was asked for ($role)', (viewer) => {
    expect(textsOf(viewer).filter((text) => /propuesta/i.test(text))).toEqual([]);
  });

  it.each(LENDER_STARTED)('is a proposal when the loan was offered ($role)', (viewer) => {
    expect(textsOf(viewer).filter((text) => /solicitud/i.test(text))).toEqual([]);
  });
});
