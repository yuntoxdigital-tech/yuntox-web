import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ready, run } from '@/features/agreements/domain/signing.fixtures';
import type { Agreement } from '@/features/agreements/domain/types';
import type { SigningSession } from '@/shared/domain/signing';
import { AppError } from '@/shared/http/app-error';
import { pendingRecord } from './use-signature-sync';

const prepared = run(ready, '2026-12-01T18:00:00.000Z', { type: 'prepareDocuments', document: 'doc-1' });
const DAY_15 = Date.parse('2026-12-15T18:00:00.000Z');
const DAY_16 = Date.parse('2026-12-16T18:00:00.000Z');
const session: SigningSession = {
  reference: 'doc-1',
  status: 'pending',
  documents: [
    {
      type: 'loanContract',
      status: 'pending',
      signers: [{ party: 'creator', name: 'Ana', hasSigned: false }],
    },
  ],
};
const answered = (at: number) => ({ data: session, error: null, dataUpdatedAt: at, errorUpdatedAt: 0 });
const cancelled = (at: number) => ({
  data: session,
  error: new AppError('conflict', 'signing-cancelled'),
  dataUpdatedAt: DAY_15,
  errorUpdatedAt: at,
});

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(DAY_16);
});

describe('what is recorded from DIGID', () => {
  it('ends the time to sign only with an answer given after the last day', () => {
    expect(pendingRecord(prepared, answered(DAY_15))).toBeNull();
    expect(pendingRecord(prepared, answered(DAY_16))).toEqual({ type: 'expireSigning' });
  });

  it('ends the time to sign also when DIGID no longer has the document', () => {
    const gone = { ...cancelled(DAY_16), error: new AppError('conflict', 'signing-not-found') };
    expect(pendingRecord(prepared, gone)).toEqual({ type: 'expireSigning' });
  });

  it('never lets the guarantor take the deadline away once it passed', () => {
    const guarantor: Agreement = { ...prepared, role: 'guarantor' };
    expect(pendingRecord(guarantor, cancelled(DAY_16))).toBeNull();
    expect(pendingRecord(guarantor, cancelled(DAY_15))).toEqual({ type: 'voidDocuments' });
    expect(pendingRecord(prepared, cancelled(DAY_16))).toEqual({ type: 'expireSigning' });
  });
});
