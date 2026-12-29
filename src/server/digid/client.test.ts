import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createDigidClient } from './client';

const fetchMock = vi.fn<typeof fetch>();
const client = createDigidClient({ baseUrl: 'https://digid.example', clientId: 7, token: 'secret-token' });
const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it('registers people who share a name as different people', async () => {
  reply({ Success: true, Data: { id: 1 } });
  reply({ Success: true, Data: { id: 2 } });
  reply({ Success: true, Data: { id: 1, newSignatory: false } });
  for (const email of ['ana@example.com', 'otra@example.com', ' ANA@example.com']) {
    await client.createSignatory({ name: 'Ana López', email });
  }
  const [first, second, repeated] = fetchMock.mock.calls.map(
    ([, init]) => (JSON.parse(String(init?.body)) as { Name: string }).Name,
  );
  expect(first).toMatch(/^Ana López [0-9a-f]{8}$/);
  expect(second).not.toBe(first);
  expect(repeated).toBe(first);
});

it('reads who has signed', async () => {
  const person = { attempt_kyc: 0, url_sign: 'https://digid.example/firma_autografa/x' };
  reply({
    document: { id: 5, status: 'En proceso de firma' },
    signatories: [
      { ...person, id: 1, name: 'Ana', status: 3, signature: { fecha: '2026-12-23 12:00:00' } },
      { ...person, id: 2, name: 'Eva', status: 1, signature: null },
    ],
  });
  const { signatories } = await client.getDocument(5);
  expect(signatories).toMatchObject([
    { id: 1, hasSigned: true },
    { id: 2, hasSigned: false },
  ]);
});

it('reports failures without exposing the token', async () => {
  reply({ Success: false, Message: 'NameDoc es requerido.' }, 400);
  const failure = client.cancelDocument(5).catch(String);
  await expect(failure).resolves.toBe('DigidError: rejected: 400 NameDoc es requerido.');
  reply({ Success: false, Message: 'Firmante inválido.' });
  await expect(client.cancelDocument(5)).rejects.toMatchObject({ code: 'rejected' });
  reply({}, 503);
  await expect(client.getDocument(5)).rejects.toMatchObject({ code: 'unavailable' });
  reply({ unexpected: true });
  await expect(client.getDocument(5)).rejects.toMatchObject({ code: 'invalid-response' });
  fetchMock.mockRejectedValueOnce(new TypeError('secret-token'));
  await expect(client.getDocument(5).catch(String)).resolves.toBe('DigidError: unavailable: TypeError');
});

it('recognises a failure even when another field is unexpected', async () => {
  reply({ success: false, message: 'No permitido', error: null });
  await expect(client.cancelDocument(5)).rejects.toMatchObject({ code: 'rejected' });
});

it('gives back the signed package only when it is a ZIP', async () => {
  fetchMock.mockResolvedValueOnce(new Response('PK-signed'));
  await expect((await client.downloadSignedPackage(5)).text()).resolves.toBe('PK-signed');
  reply({ success: false, message: 'Documento no listo' });
  await expect(client.downloadSignedPackage(5)).rejects.toMatchObject({ code: 'invalid-response' });
});

it('repeats a call only when the database of DIGID asks for it', async () => {
  const fail = (message: string) =>
    fetchMock.mockResolvedValueOnce(Response.json({ message }, { status: 500 }));
  fail('Deadlock found when trying to get lock; try restarting transaction');
  reply({ Success: true, Data: { id: 5 } });
  expect(await client.createSignatory({ name: 'Ana', email: 'ana@example.com' })).toBe(5);
  expect(fetchMock).toHaveBeenCalledTimes(2);

  fail('Server Error');
  await expect(client.createSignatory({ name: 'Ana', email: 'ana@example.com' })).rejects.toMatchObject({
    code: 'unavailable',
  });
  expect(fetchMock).toHaveBeenCalledTimes(3);
});
