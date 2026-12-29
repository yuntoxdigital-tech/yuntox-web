import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS, pendingConsents, type LegalDocumentId } from './consent';

const accepted = (document: LegalDocumentId, version: string = LEGAL_DOCUMENTS[document].version) => ({
  document,
  version,
  acceptedAt: '2026-12-28T18:00:00.000Z',
});

describe('consent', () => {
  it('asks for what was never accepted', () => {
    expect(pendingConsents([], ['terms', 'privacy'])).toEqual(['terms', 'privacy']);
  });

  it('asks again when the version changes, keeping the other one', () => {
    const records = [accepted('terms', '0.0'), accepted('privacy')];
    expect(pendingConsents(records, ['terms', 'privacy'])).toEqual(['terms']);
  });

  it('is satisfied by any record of the current version', () => {
    const records = [accepted('terms', '0.0'), accepted('terms'), accepted('privacy')];
    expect(pendingConsents(records, ['terms', 'privacy'])).toEqual([]);
  });

  it('never takes the identity consent from the general one', () => {
    expect(pendingConsents([accepted('terms'), accepted('privacy')], ['identity'])).toEqual(['identity']);
  });

  it('gives every document a version and a date', () => {
    for (const { version, date } of Object.values(LEGAL_DOCUMENTS)) {
      expect(version).not.toBe('');
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
