import { createServer, type IncomingMessage, type Server } from 'node:http';
import { expect, test, type APIResponse } from '@playwright/test';

const API_PORT = 4599;
const ORIGIN = 'http://localhost:4517';
const TOKENS = { accessToken: 'access-1', refreshToken: 'refresh-1' };

interface ReceivedRequest {
  method: string | undefined;
  url: string | undefined;
  headers: IncomingMessage['headers'];
  body: string;
}

let api: Server;
let received: ReceivedRequest[] = [];
let nextStatus = 200;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  api = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    received.push({ method: request.method, url: request.url, headers: request.headers, body });
    response.writeHead(nextStatus, { 'Content-Type': 'application/json', 'Set-Cookie': 'upstream=leak' });
    response.end(JSON.stringify(request.url?.includes('/auth/') ? TOKENS : { ok: true }));
  });
  await new Promise<void>((resolve) => api.listen(API_PORT, resolve));
});
test.afterAll(() => api.close());
test.beforeEach(() => {
  received = [];
  nextStatus = 200;
});

const cookiesOf = (response: APIResponse) =>
  response
    .headersArray()
    .filter(({ name }) => name.toLowerCase() === 'set-cookie')
    .map(({ value }) => value);

test('signing in stores the tokens in protected cookies only', async ({ request }) => {
  const response = await request.post('/api/auth/login', {
    headers: { origin: ORIGIN },
    data: { phone: '5500000000', password: 'secret' },
  });
  expect(response.status()).toBe(204);
  expect(await response.text()).toBe('');
  expect(received[0]).toMatchObject({ method: 'POST', url: '/api/v1/auth/login' });
  expect(JSON.parse(received[0]?.body ?? '')).toEqual({ phone: '+525500000000', password: 'secret' });

  const cookies = cookiesOf(response);
  expect(cookies).toHaveLength(3);
  for (const cookie of cookies) expect(cookie).toMatch(/Secure; HttpOnly; SameSite=lax/i);
});

test('rejects writes from another origin before calling the API', async ({ request }) => {
  const forged: Record<string, string>[] = [{ origin: 'https://evil.example' }, {}];
  for (const headers of forged) {
    const response = await request.post('/api/auth/login', { headers, data: { phone: '5500000000' } });
    expect(response.status()).toBe(403);
  }
  expect(received).toEqual([]);
});

test('forwards listed operations with the token and the idempotency key', async ({ request }) => {
  const response = await request.post('/api/bff/agreements/YTX-1/commands', {
    headers: { origin: ORIGIN, cookie: '__Host-yuntox_access=access-1', 'idempotency-key': 'key-1' },
    data: { type: 'send' },
  });
  expect(response.status()).toBe(200);
  expect(cookiesOf(response)).toEqual([]);
  const { headers, url } = received[0] ?? { headers: {}, url: '' };
  expect(url).toBe('/api/v1/agreements/YTX-1/commands');
  expect(headers).toMatchObject({ authorization: 'Bearer access-1', 'idempotency-key': 'key-1' });
  expect(headers.cookie).toBeUndefined();
});

test('blocks unlisted routes and anonymous access, except the simulator', async ({ request }) => {
  const headers = { origin: ORIGIN };
  expect((await request.get('/api/bff/admin/users')).status()).toBe(404);
  expect((await request.get('/api/bff/agreements/%2e%2e%2fadmin')).status()).toBe(404);
  expect((await request.get('/api/bff/agreements')).status()).toBe(401);
  expect(received).toEqual([]);
  expect((await request.post('/api/bff/simulations', { headers, data: {} })).status()).toBe(200);
});

test('forwards query parameters and rejects oversized bodies', async ({ request }) => {
  const headers = { origin: ORIGIN, cookie: '__Host-yuntox_access=access-1' };
  await request.get('/api/bff/agreements?cursor=abc', { headers });
  expect(received[0]?.url).toBe('/api/v1/agreements?cursor=abc');
  const huge = { headers, data: { text: 'x'.repeat(600 * 1024) } };
  expect((await request.post('/api/bff/agreements', huge)).status()).toBe(413);
  expect((await request.post('/api/auth/login', huge)).status()).toBe(400);
  expect(received).toHaveLength(1);
});

test('a refresh stores the rotated tokens', async ({ request }) => {
  const headers = {
    origin: ORIGIN,
    cookie: '__Host-yuntox_refresh=refresh-0; __Host-yuntox_account=5500000000',
  };
  const response = await request.post('/api/auth/refresh', { headers });
  expect(response.status()).toBe(204);
  expect(JSON.parse(received[0]?.body ?? '')).toEqual({ refreshToken: 'refresh-0' });
  const cookies = cookiesOf(response);
  expect(cookies).toHaveLength(3);
  expect(cookies.join()).toContain('__Host-yuntox_access=access-1');
  expect(cookies.join()).toContain('__Host-yuntox_refresh=refresh-1');
  expect(cookies.join()).toContain('__Host-yuntox_account=5500000000');
});

test('signing out ends the session in the API and in the browser, even if the API fails', async ({
  request,
}) => {
  const headers = {
    origin: ORIGIN,
    cookie: '__Host-yuntox_access=access-1; __Host-yuntox_refresh=refresh-1',
  };
  for (const status of [200, 503]) {
    received = [];
    nextStatus = status;
    const response = await request.post('/api/auth/logout', { headers });
    expect(response.status()).toBe(204);
    expect(received[0]).toMatchObject({ url: '/api/v1/auth/logout', body: '{"refreshToken":"refresh-1"}' });
    const cookies = cookiesOf(response);
    expect(cookies).toHaveLength(3);
    for (const cookie of cookies) expect(cookie).toMatch(/=;.*Max-Age=0/i);
  }
});

test('a failed refresh signs out only when the token was rejected', async ({ request }) => {
  const headers = { origin: ORIGIN, cookie: '__Host-yuntox_refresh=refresh-1' };
  nextStatus = 503;
  const unavailable = await request.post('/api/auth/refresh', { headers });
  expect(unavailable.status()).toBe(503);
  expect(cookiesOf(unavailable)).toEqual([]);
  nextStatus = 401;
  const rejected = await request.post('/api/auth/refresh', { headers });
  expect(rejected.status()).toBe(401);
  expect(cookiesOf(rejected)).toHaveLength(3);
});
