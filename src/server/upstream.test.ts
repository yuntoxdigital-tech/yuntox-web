import { afterEach, expect, it, vi } from 'vitest';
import { callUpstream, relay } from './upstream';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const relayed = async (type: string) =>
  (await relay(new Response('<b>x</b>', { headers: { 'Content-Type': type } }))).headers.get('content-type');

it('never serves an answer of the API as a page', async () => {
  expect(await relayed('text/html')).toBe('application/json');
  expect(await relayed('image/svg+xml')).toBe('application/json');
  expect(await relayed('application/problem+json')).toBe('application/problem+json');
});

it('keeps what the API says when it fails on the server', async () => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:4599');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubGlobal('fetch', async () => new Response('{"detail":"internal stack"}', { status: 500 }));
  const response = await relay(await callUpstream('/profile', { method: 'GET' }));
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain('internal stack');
});
