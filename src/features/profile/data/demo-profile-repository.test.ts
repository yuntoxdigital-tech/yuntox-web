import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberOpenedAccount } from '@/shared/lib/opened-account';
import { demoProfileRepository } from './demo-profile-repository';
import { SAMPLE_PROFILE } from './sample-profile';

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const storage = memoryStorage();
const KEY = 'yuntox.profile.5500000000';

beforeEach(() => {
  storage.items.clear();
  vi.stubGlobal('sessionStorage', storage);
  vi.stubGlobal('document', { cookie: 'yuntox_demo_account=5500000000' });
});
afterEach(() => {
  rememberOpenedAccount(null);
  vi.unstubAllGlobals();
});

describe('demo profile', () => {
  it('drops the old second acceptance and keeps every datum', async () => {
    storage.setItem(KEY, JSON.stringify({ ...SAMPLE_PROFILE, accepted: true, isComplete: true }));
    const loaded = await demoProfileRepository.load();
    expect(loaded).not.toHaveProperty('accepted');
    expect(loaded).toMatchObject({
      rfc: SAMPLE_PROFILE.rfc,
      street: SAMPLE_PROFILE.street,
      isComplete: true,
    });
  });

  it('neither reads nor saves once another account signed in in another tab', async () => {
    rememberOpenedAccount('5511111111');
    await expect(demoProfileRepository.load()).rejects.toMatchObject({ kind: 'unauthorized' });
    await expect(demoProfileRepository.save({ ...SAMPLE_PROFILE, isComplete: false })).rejects.toMatchObject({
      kind: 'unauthorized',
    });
    expect(storage.items.size).toBe(0);
  });
});
