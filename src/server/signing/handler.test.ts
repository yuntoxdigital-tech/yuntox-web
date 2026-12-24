import { expect, it, vi } from 'vitest';
import { handleSigning } from './handler';

vi.mock('./availability', () => ({
  readSigningConfig: () => ({ baseUrl: 'http://localhost', clientId: 1, token: 'fake' }),
}));

const send = (method: string) =>
  handleSigning(
    new Request('http://localhost:3000/api/signing', {
      method,
      headers: { origin: 'http://localhost:3000', host: 'localhost:3000' },
    }),
    async () => new Response(null, { status: 204 }),
  );

it('still cancels documents after the limit of new ones', async () => {
  for (let write = 0; write < 60; write += 1) expect((await send('POST')).status).toBe(204);
  expect((await send('POST')).status).toBe(429);
  expect((await send('DELETE')).status).toBe(204);
});
