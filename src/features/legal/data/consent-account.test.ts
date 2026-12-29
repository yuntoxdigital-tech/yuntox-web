import { afterEach, expect, it, vi } from 'vitest';
import { rememberOpenedAccount } from '@/shared/lib/opened-account';
import { consentRepository } from './consent-repository';

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

afterEach(() => {
  rememberOpenedAccount(null);
  vi.unstubAllGlobals();
});

it('records nothing once another account signed in in another tab', async () => {
  const storage = memoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
  vi.stubGlobal('document', { cookie: 'yuntox_demo_account=5511111111' });
  rememberOpenedAccount('5500000000');

  await expect(consentRepository.accept(['terms'])).rejects.toMatchObject({ kind: 'unauthorized' });
  expect(storage.items.size).toBe(0);
});
