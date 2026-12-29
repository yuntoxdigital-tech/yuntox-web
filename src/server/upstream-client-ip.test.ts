import { afterEach, expect, it, vi } from 'vitest';
import { callUpstream } from './upstream';

let incoming = new Headers();
vi.mock('next/headers', () => ({ headers: async () => incoming }));

async function sentHeaders(): Promise<Headers> {
  let sent = new Headers();
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    sent = new Headers(init.headers);
    return Response.json({});
  });
  await callUpstream('/x', { method: 'GET' });
  return sent;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  incoming = new Headers();
});

it('sends no client address while no trusted header is configured', async () => {
  vi.stubEnv('API_BASE_URL', 'https://api.example.com');
  incoming = new Headers({ 'X-Real-IP': '203.0.113.7', 'X-Forwarded-For': '203.0.113.7' });
  expect((await sentHeaders()).has('x-forwarded-for')).toBe(false);
});

it('forwards the address of the configured header only, and only when it is one address', async () => {
  vi.stubEnv('API_BASE_URL', 'https://api.example.com');
  vi.stubEnv('CLIENT_IP_HEADER', 'X-Real-IP');
  incoming = new Headers({ 'X-Real-IP': '203.0.113.7', 'X-Forwarded-For': '198.51.100.1' });
  expect((await sentHeaders()).get('x-forwarded-for')).toBe('203.0.113.7');
  for (const value of ['', 'unknown', '203.0.113.7, 198.51.100.1']) {
    incoming = new Headers({ 'X-Real-IP': value });
    expect((await sentHeaders()).has('x-forwarded-for')).toBe(false);
  }
});
