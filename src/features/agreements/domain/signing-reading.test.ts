import { describe, expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { createDraft } from './lifecycle';
import { isReadyToSign, readingMark } from './signing-reading';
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
if (!quoted.ok) throw new Error('quote');

const agreement: Agreement = {
  ...createDraft(
    'YTX-1',
    { role: 'lender', counterpartyName: 'Daniela', quote: quoted.value, safeguards: [] },
    '2026-12-28T18:00:00.000Z',
  ),
  safeguards: ['loanContract', 'promissoryNote'],
};
const marks = (viewer: Agreement) =>
  (['loanContract', 'promissoryNote'] as const).map((id) => readingMark(viewer, id));

describe('reading before signing', () => {
  it('needs every document that is going to be signed', () => {
    expect(isReadyToSign(agreement, [], false)).toBe(false);
    expect(isReadyToSign(agreement, marks(agreement).slice(0, 1), false)).toBe(false);
    expect(isReadyToSign(agreement, marks(agreement), false)).toBe(true);
  });

  it('counts per person and per version', () => {
    expect(isReadyToSign({ ...agreement, version: agreement.version + 1 }, marks(agreement), false)).toBe(
      false,
    );
    expect(
      isReadyToSign({ ...agreement, isInitiator: !agreement.isInitiator }, marks(agreement), false),
    ).toBe(false);
  });

  it('also needs the box of the guarantor', () => {
    const guarantor: Agreement = { ...agreement, role: 'guarantor' };
    expect(isReadyToSign(guarantor, marks(guarantor), false)).toBe(false);
    expect(isReadyToSign(guarantor, marks(guarantor), true)).toBe(true);
  });
});
