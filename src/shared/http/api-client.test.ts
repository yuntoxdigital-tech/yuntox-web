import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { apiRequest, authRequest } from './api-client';

const schema = z.object({ id: z.number() });
const json = (body: unknown, status = 200) => Response.json(body, { status });
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('navigator', { locks: { request: (_name: string, run: () => unknown) => run() } });
});
afterEach(() => vi.unstubAllGlobals());

describe('apiRequest', () => {
  it('validates and returns the payload', async () => {
    fetchMock.mockResolvedValueOnce(json({ id: 1 }));
    await expect(apiRequest('/things', { schema })).resolves.toEqual({ id: 1 });
  });

  it('refreshes an expired session once and repeats the same request', async () => {
    fetchMock
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json({ id: 2 }));
    const options = { method: 'POST', body: {}, schema, idempotencyKey: 'key-1' } as const;
    await expect(apiRequest('/things', options)).resolves.toEqual({ id: 2 });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/bff/things',
      '/api/auth/refresh',
      '/api/bff/things',
    ]);
    expect(fetchMock.mock.calls[2]?.[1]?.headers).toMatchObject({ 'Idempotency-Key': 'key-1' });
  });

  it('gives up when the refresh is rejected', async () => {
    fetchMock.mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json({}, 401));
    await expect(apiRequest('/things', { schema })).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shares one refresh between simultaneous requests', async () => {
    let isFresh = false;
    fetchMock.mockImplementation(async (url) => {
      if (url === '/api/auth/refresh') {
        isFresh = true;
        return new Response(null, { status: 204 });
      }
      return isFresh ? json({ id: 1 }) : json({}, 401);
    });
    await Promise.all([apiRequest('/a', { schema }), apiRequest('/b', { schema })]);
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/auth/refresh')).toHaveLength(1);
  });

  it('does not blame the session when the refresh service or the permissions fail', async () => {
    fetchMock.mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json({}, 503));
    await expect(apiRequest('/things', { schema })).rejects.toMatchObject({ kind: 'unavailable' });
    fetchMock.mockResolvedValueOnce(json({}, 403));
    await expect(apiRequest('/things', { schema })).rejects.toMatchObject({ kind: 'forbidden' });
  });

  it('maps problem details, network failures and malformed payloads', async () => {
    fetchMock.mockResolvedValueOnce(json({ type: 'https://yuntox.mx/problems/stale-version' }, 409));
    await expect(apiRequest('/x', { schema })).rejects.toMatchObject({
      kind: 'conflict',
      code: 'stale-version',
    });
    fetchMock.mockRejectedValueOnce(new TypeError('failed'));
    await expect(apiRequest('/x', { schema })).rejects.toMatchObject({ kind: 'network' });
    fetchMock.mockResolvedValueOnce(json({ id: 'no' }));
    await expect(apiRequest('/x', { schema })).rejects.toMatchObject({ code: 'invalid-response' });
  });
});

it('authRequest never tries to refresh', async () => {
  fetchMock.mockResolvedValueOnce(json({ type: 'invalid-credentials' }, 401));
  await expect(authRequest('login', { schema })).rejects.toMatchObject({ code: 'invalid-credentials' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
