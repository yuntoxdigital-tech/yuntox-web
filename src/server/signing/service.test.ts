import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  bodiesOf,
  cancelled,
  change,
  fake,
  orphan,
  prepare,
  quote,
  request,
  service,
  silence,
  startFakeDigid,
  waiting,
} from './service.fixtures';

beforeEach(startFakeDigid);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('creates one document per type, registering each person once', async () => {
  const session = await service.prepare(request, quote, waiting);
  expect(session.status).toBe('pending');
  expect(session.documents.map(({ type, status }) => [type, status])).toEqual([
    ['loanContract', 'pending'],
    ['promissoryNote', 'pending'],
  ]);
  expect(session.documents[0]?.signers).toEqual([
    { party: 'creator', name: 'Ana López', signUrl: 'https://digid.example/firma/11', hasSigned: false },
    // Who prepares gets its own link and nobody else's.
    { party: 'counterparty', name: 'Luis Pérez', hasSigned: false },
  ]);
  expect(bodiesOf('save_signatory')).toHaveLength(2);
  expect(bodiesOf('add_assigned_doc')).toMatchObject([{ IdDocument: 99 }, { IdDocument: 100 }]);
  const files = bodiesOf('create_doc').map((form) => (form as FormData).get('FileDoc') as File);
  expect(files.map(({ name }) => name)).toEqual([
    'YUNTOX-PRUEBA-YTX-2026-00477-contrato.pdf',
    'YUNTOX-PRUEBA-YTX-2026-00477-pagaré.pdf',
  ]);

  const [sent] = bodiesOf('signature/send') as {
    SignatureCoordinates: string;
    Notify: boolean;
    FolioPremium: number;
  }[];
  expect(sent).toMatchObject({ Notify: false, FolioPremium: 0 });
  const places = JSON.parse(sent?.SignatureCoordinates ?? '') as Record<string, number | string>[];
  expect(places.map(({ firmante, nombre }) => [firmante, nombre])).toEqual([
    [11, 'Ana López'],
    [12, 'Luis Pérez'],
  ]);
  expect(places[1]?.ydoc).toBeGreaterThan(Number(places[0]?.ydoc));
  expect(places[1]?.ydoc).toBeLessThan(Number(places[1]?.altoPagina));
  // The documentation counts `y` from the start of the document.
  const { y, ydoc, pagina, altoPagina } = places[1] ?? {};
  expect(y).toBe((Number(pagina) - 1) * Number(altoPagina) + Number(ydoc));
});

it('creates a single document when the agreement has one', async () => {
  const one = { ...request, documents: ['promissoryNote' as const] };
  const session = await service.prepare(one, quote, waiting);
  expect(session.documents.map(({ type }) => type)).toEqual(['promissoryNote']);
  expect(bodiesOf('create_doc')).toHaveLength(1);
});

it('gives only the signing links of the person who asks', async () => {
  const reference = await prepare();
  const linksFor = async (party?: 'creator' | 'counterparty') =>
    (await service.read(reference, party)).documents.flatMap(({ signers }) =>
      signers.map(({ signUrl }) => signUrl),
    );
  const own = 'https://digid.example/firma/12';
  expect(await linksFor('counterparty')).toEqual([undefined, own, undefined, own]);
  expect(await linksFor()).toEqual([undefined, undefined, undefined, undefined]);
});

it('is completed only once every document is', async () => {
  const reference = await prepare();
  change(99, { status: 'Completado', signed: [11, 12] });
  expect((await service.read(reference)).status).toBe('pending');
  change(100, { status: 'Completado', signed: [11, 12] });
  expect((await service.read(reference)).status).toBe('completed');
});

it('cancels the first document when the second one fails', async () => {
  fake.failing = { path: 'signature/send', call: 2, status: 400 };
  await expect(prepare()).rejects.toMatchObject({ code: 'rejected' });
  expect(cancelled()).toEqual([99, 100]);

  fake.calls = [];
  fake.documents = new Map();
  fake.failing = { path: 'create_doc', call: 2, status: 400 };
  await expect(prepare()).rejects.toMatchObject({ code: 'rejected' });
  expect(cancelled()).toEqual([99]);
});

it('does not leave documents open when nobody waits for their reference', async () => {
  await expect(service.prepare(request, quote, AbortSignal.abort())).rejects.toThrow('browser left');
  expect(cancelled()).toEqual([99, 100]);
});

it('limits the whole preparation and still cancels the documents', async () => {
  const expired = AbortSignal.abort(new DOMException('', 'TimeoutError'));
  const answer = globalThis.fetch;
  vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => new AbortController().signal);
  let starts = 0;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    if (url.pathname.endsWith('signature/send') && (starts += 1) === 2) throw expired.reason;
    return answer(url, init);
  });
  await expect(prepare()).rejects.toMatchObject({ code: 'timeout' });
  expect(AbortSignal.timeout).toHaveBeenCalledWith(35_000);
  expect(cancelled()).toEqual([99, 100]);
});

it('logs the number of each document that could not be cancelled', async () => {
  const log = silence();
  const answer = globalThis.fetch;
  let starts = 0;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) =>
    url.pathname.endsWith('document/cancel') ||
    (url.pathname.endsWith('signature/send') && (starts += 1) === 2)
      ? Response.json({ message: 'Ana López' }, { status: 500 })
      : answer(url, init),
  );
  await expect(prepare()).rejects.toMatchObject({ code: 'unavailable' });
  expect(log.mock.calls).toEqual([orphan(99), orphan(100)]);
});

it.each([
  ['Completado', 'completed'],
  ['Cancelado', 'cancelled'],
  ['Algo nuevo', 'pending'],
])('translates the status %s', async (status, expected) => {
  fake.initialStatus = status;
  expect((await service.prepare(request, quote, waiting)).status).toBe(expected);
});
