import { afterEach, expect, it, vi } from 'vitest';
import { claimDrafts, clearBrowserData } from './browser-data';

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

const stubSession = (initial: Record<string, string>) => {
  const values = Object.assign(Object.create(null) as Record<string, string>, initial);
  Object.defineProperties(values, {
    getItem: { value: (key: string) => values[key] ?? null },
    setItem: { value: (key: string, value: string) => void (values[key] = value) },
    removeItem: { value: (key: string) => void delete values[key] },
  });
  vi.stubGlobal('sessionStorage', values);
  return values;
};

it('keeps the drafts of a guest and of the same account, and drops them for any other', () => {
  const session = stubSession({ 'yuntox.loan-draft.v2': '{}', 'yuntox.toast': 'ok' });
  claimDrafts(null);
  claimDrafts('5500000000');
  claimDrafts('5500000000');
  expect(Object.keys(session)).toContain('yuntox.loan-draft.v2');
  session['yuntox.new-agreement.v1'] = '{}';
  session['yuntox.edit.YTX-1.now'] = '{}';
  claimDrafts('5511111111');
  expect(Object.keys(session)).toEqual(['yuntox.toast', 'yuntox.owner']);
  session['yuntox.simulator-form.v2'] = '{}';
  claimDrafts(null);
  expect(Object.keys(session)).toEqual(['yuntox.toast']);
});
