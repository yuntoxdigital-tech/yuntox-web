import { afterEach, expect, it, vi } from 'vitest';
import { rememberOpenedAccount } from '@/shared/lib/opened-account';
import { referenceStore } from './reference-store';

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

it('keeps no document for an account other than the one of the screen', () => {
  const storage = memoryStorage();
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('document', { cookie: 'yuntox_demo_account=5511111111' });
  rememberOpenedAccount('5500000000');

  expect(() => referenceStore.save('YTX-2026-00478', 'reference')).toThrow(
    expect.objectContaining({ kind: 'unauthorized' }),
  );
  expect(storage.items.size).toBe(0);
});
