import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS, pendingConsents } from '@/shared/domain/consent';
import { createDemoConsentRepository } from './demo-consent-repository';

function setUp() {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
  let account = '5500000000';
  return {
    items,
    repository: createDemoConsentRepository(
      () => storage,
      () => account,
    ),
    signInAs: (next: string) => void (account = next),
  };
}

describe('demo consents', () => {
  it('keeps version and date of each acceptance, by account', async () => {
    const { repository, signInAs } = setUp();
    const records = await repository.accept(['terms', 'privacy']);
    expect(records.map(({ document, version }) => [document, version])).toEqual([
      ['terms', LEGAL_DOCUMENTS.terms.version],
      ['privacy', LEGAL_DOCUMENTS.privacy.version],
    ]);
    for (const { acceptedAt } of records) expect(Number.isNaN(Date.parse(acceptedAt))).toBe(false);
    expect(await repository.load()).toEqual(records);
    signInAs('5511111111');
    expect(await repository.load()).toEqual([]);
  });

  it('keeps reading a history with a document it does not know, without counting it', async () => {
    const { repository, items } = setUp();
    const unknown = { document: 'marketing', version: '1', acceptedAt: '2026-12-28T18:00:00.000Z' };
    items.set('yuntox.consent.5500000000', JSON.stringify([unknown]));
    expect(await repository.load()).toEqual([unknown]);
    expect(pendingConsents(await repository.load(), ['terms'])).toEqual(['terms']);
    expect(await repository.accept(['terms'])).toContainEqual(unknown);
  });

  it('keeps the record of a withdrawn consent with its date, and stops counting it', async () => {
    const { repository } = setUp();
    await repository.accept(['terms', 'identity']);
    const records = await repository.revoke('identity');
    expect(records).toHaveLength(2);
    expect(Date.parse(records[1]?.revokedAt ?? '')).not.toBeNaN();
    expect(pendingConsents(records, ['terms', 'identity'])).toEqual(['identity']);
    const again = await repository.accept(['identity']);
    expect(again).toHaveLength(3);
    expect(pendingConsents(again, ['identity'])).toEqual([]);
  });

  it('appends to the history', async () => {
    const { repository } = setUp();
    await repository.accept(['terms']);
    expect(await repository.accept(['identity'])).toHaveLength(2);
  });

  it('fails as a storage error without overwriting what it cannot read', async () => {
    const { repository, items } = setUp();
    items.set('yuntox.consent.5500000000', '{broken');
    await expect(repository.accept(['terms'])).rejects.toMatchObject({ kind: 'storage' });
    expect(items.get('yuntox.consent.5500000000')).toBe('{broken');
  });
});
