import { expect, it, vi } from 'vitest';
import { POST } from './route';

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => ({ value: 'token' }) }) }));
vi.mock('@/server/session', () => ({ readAccount: async () => '5511111111' }));
vi.mock('@/server/same-origin', () => ({ isSameOrigin: () => true }));
const callUpstream = vi.fn<(...args: unknown[]) => Promise<Response>>(
  async () => new Response('{"state":"valid"}'),
);
vi.mock('@/server/upstream', () => ({
  callUpstream: (...args: unknown[]) => callUpstream(...args),
  relay: (response: Response) => response,
}));

const ask = (body: object) =>
  POST(
    new Request('http://localhost/api/links', {
      method: 'POST',
      headers: { 'X-Yuntox-Account': '5500000000' },
      body: JSON.stringify({ token: 'a'.repeat(22), ...body }),
    }),
  );

it('refuses a tab opened by another account, and still answers it as a guest', async () => {
  const refused = await ask({});
  expect(refused.status).toBe(401);
  expect(await refused.text()).toContain('account-changed');
  expect(callUpstream).not.toHaveBeenCalled();
  expect((await ask({ asGuest: true })).status).toBe(200);
});
