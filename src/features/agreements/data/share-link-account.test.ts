import { afterEach, expect, it, vi } from 'vitest';
import { rememberOpenedAccount } from '@/shared/lib/opened-account';
import { buildExampleAgreements } from './example-agreements';
import { memoryStorage } from './memory-storage';
import { shareLinkRepository } from './share-link-repository';

afterEach(() => {
  rememberOpenedAccount(null);
  vi.unstubAllGlobals();
});

/** Folios repeat between demo accounts, so a link saved for the other one would open its agreement. */
it('creates no link once another account signed in in another tab', async () => {
  const storage = memoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
  vi.stubGlobal('document', { cookie: 'yuntox_demo_account=5511111111' });
  rememberOpenedAccount('5500000000');
  const [agreement] = buildExampleAgreements(new Date());
  if (!agreement) throw new Error('Missing examples');

  await expect(shareLinkRepository.create(agreement)).rejects.toMatchObject({ kind: 'unauthorized' });
  expect(storage.length).toBe(0);
});
