import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createDigidClient } from './client';

const fetchMock = vi.fn<typeof fetch>();
const client = createDigidClient({ baseUrl: 'https://digid.test', clientId: 7, token: 'secret-token' });
const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
const sentBody = (): unknown => JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));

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

it('sends the coordinates as text with the names DIGID expects', async () => {
  reply({ Success: true, MessagePreferences: '' });
  const placement = { signatoryId: 1, signatoryName: 'Ana', page: 2, pageWidth: 612, pageHeight: 792 };
  await client.startSigning({
    documentId: 5,
    placements: [{ ...placement, left: 60, top: 560 }],
    isCertified: false,
    notify: false,
  });
  const body = sentBody() as { SignatureCoordinates: string };
  expect(body).toMatchObject({ IdDoc: 5, IdClient: 7, FolioPremium: 0, TypeSign: 2, Notify: false });
  expect(JSON.parse(body.SignatureCoordinates)).toMatchObject([
    { firmante: 1, pagina: 2, AnchoPagina: 612, altoPagina: 792, xDoc: 60, ydoc: 560 },
  ]);
});

it('reads who has signed', async () => {
  const person = { attempt_kyc: 0, url_sign: 'https://digid.test/firma_autografa/x' };
  reply({
    document: { id: 5, status: 'En proceso de firma' },
    signatories: [
      { ...person, id: 1, name: 'Ana', status: 3, signature: { fecha: '2026-12-23 12:00:00' } },
      { ...person, id: 2, name: 'Eva', status: 1, signature: null },
    ],
  });
  const { signatories } = await client.getDocument(5);
  expect(signatories).toMatchObject([
    { id: 1, hasSigned: true, signedAt: '2026-12-23 12:00:00' },
    { id: 2, hasSigned: false, signedAt: null },
  ]);
});

it('reports failures without exposing the token', async () => {
  reply({ Success: false, Message: 'NameDoc es requerido.' }, 400);
  const failure = client.cancelDocument(5).catch(String);
  await expect(failure).resolves.toBe('DigidError: rejected: 400 NameDoc es requerido.');
  reply({}, 503);
  await expect(client.getDocument(5)).rejects.toMatchObject({ code: 'unavailable' });
  reply({ unexpected: true });
  await expect(client.getDocument(5)).rejects.toMatchObject({ code: 'invalid-response' });
  fetchMock.mockRejectedValueOnce(new TypeError('secret-token'));
  await expect(client.getDocument(5).catch(String)).resolves.toBe('DigidError: unavailable: TypeError');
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
