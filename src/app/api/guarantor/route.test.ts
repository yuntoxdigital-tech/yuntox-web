import { expect, it, vi } from 'vitest';
import { POST } from './route';

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => ({ value: 'token' }) }) }));
vi.mock('@/server/session', () => ({ readAccount: async () => '5511111111' }));
vi.mock('@/server/same-origin', () => ({ isSameOrigin: () => true }));
const callUpstream = vi.fn<(...args: unknown[]) => Promise<Response>>(
  async () => new Response('{"state":"open"}'),
);
vi.mock('@/server/upstream', () => ({
  callUpstream: (...args: unknown[]) => callUpstream(...args),
  relay: (response: Response) => response,
}));

const ask = (body: object) =>
  POST(
    new Request('http://localhost/api/guarantor', {
      method: 'POST',
      headers: { 'X-Yuntox-Account': '5500000000' },
      body: JSON.stringify({ action: 'resolve', token: 'a'.repeat(22), ...body }),
    }),
  );

it('refuses a tab opened by another account, and still answers it as a guest', async () => {
  expect((await ask({})).status).toBe(401);
  expect(callUpstream).not.toHaveBeenCalled();
  expect((await ask({ asGuest: true })).status).toBe(200);
  expect(callUpstream.mock.calls[0]?.[1]).not.toHaveProperty('accessToken');
});

it('answers an incomplete link as not valid', async () => {
  const response = await ask({ token: 'short' });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ state: 'invalid' });
});
