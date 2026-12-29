import { afterEach, expect, it, vi } from 'vitest';
import type { Agreement } from '../domain/types';
import { httpShareLinkRepository } from './http-share-link-repository';

afterEach(() => vi.unstubAllGlobals());

it('accepts an answer that sends nothing as null', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ state: 'invalid', kind: null, folio: null }));
  expect(await httpShareLinkRepository.resolve('A'.repeat(22))).toEqual({ state: 'invalid' });
});

it('asks for the link again, not repeating the answer, once the proposal was sent again', async () => {
  const keys: (string | null)[] = [];
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    keys.push(new Headers(init.headers).get('idempotency-key'));
    return Response.json({ token: 'a', expiresOn: '2027-01-28' });
  });
  const agreement = { folio: 'YTX-1', version: 1, updatedAt: '2026-12-29T10:00:00.000Z' } as Agreement;
  await httpShareLinkRepository.create(agreement);
  await httpShareLinkRepository.create({ ...agreement, updatedAt: '2026-12-30T10:00:00.000Z' });
  expect(new Set(keys).size).toBe(2);
});
