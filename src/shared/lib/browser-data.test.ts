import { afterEach, expect, it, vi } from 'vitest';
import { clearBrowserData } from './browser-data';

afterEach(() => vi.unstubAllGlobals());

it('deletes what this site saved for any account and nothing else', () => {
  const removed: string[] = [];
  const local = {
    'yuntox.agreements.v4.5500000000': '[]',
    'yuntox.signing.v2.5500000001.YTX-1': 'reference',
    'other-site-setting': '1',
  };
  Object.defineProperty(local, 'removeItem', { value: (key: string) => removed.push(key) });
  const session = { clear: vi.fn() };
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);

  clearBrowserData();
  expect(removed).toEqual(['yuntox.agreements.v4.5500000000', 'yuntox.signing.v2.5500000001.YTX-1']);
  expect(session.clear).toHaveBeenCalled();
});
