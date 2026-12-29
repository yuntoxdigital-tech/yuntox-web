import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { calculateQuote, type LoanTerms } from '@/shared/domain/loan';
import type { SigningRequest } from '@/shared/domain/signing';
import { createAgreementDocument } from './agreement-document';
import { createSigningService } from './service';
import { SigningStartedError } from './signing-started-error';

const terms: LoanTerms = {
  name: 'Préstamo',
  principalCents: 1_000_000,
  interest: { method: 'fixed', amountCents: 150_000 },
  lateFee: { kind: 'daily', amountCents: 1_000 },
  frequency: 'monthly',
  customDays: 15,
  installmentCount: 12,
  startDate: '2026-12-23',
  firstPaymentDate: '2027-01-23',
};
const request: SigningRequest = {
  folio: 'YTX-2026-00477',
  creatorRole: 'borrower',
  terms,
  signers: [
    { party: 'creator', name: 'Ana López', email: 'ana@example.com' },
    { party: 'counterparty', name: 'Luis Pérez', email: 'luis@example.com' },
  ],
};
const quote = calculateQuote(terms);
if (!quote.ok) throw new Error(quote.error);

const service = createSigningService({ baseUrl: 'https://digid.test', clientId: 1, token: 'secret' });
const waiting = new AbortController().signal;
let calls: { path: string; body: unknown }[] = [];
let failingPath = '';
let documentStatus = 'En proceso de firma';

const signatory = (id: number, name: string, status: number) => ({
  id,
  name,
  status,
  url_sign: `https://digid.test/firma/${id}`,
});

beforeEach(() => {
  calls = [];
  failingPath = '';
  documentStatus = 'En proceso de firma';
  let nextSignatory = 10;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    const body = init.body instanceof FormData ? init.body : JSON.parse(String(init.body ?? 'null'));
    calls.push({ path: url.pathname, body });
    if (url.pathname === failingPath) return Response.json({ message: 'no' }, { status: 400 });
    if (url.pathname.endsWith('save_signatory')) {
      nextSignatory += 1;
      return Response.json({ Data: { id: nextSignatory } });
    }
    if (url.pathname.endsWith('create_doc')) return Response.json({ IdDocumento: 99 });
    if (!url.pathname.endsWith('info_document')) return Response.json({ success: true });
    return Response.json({
      document: { id: 99, status: documentStatus },
      // In another order, as nothing guarantees DIGID keeps ours.
      signatories: [
        signatory(12, 'Luis Pérez 0a1b2c3d - Sin RFC', 3),
        signatory(11, 'Ana López 4e5f6a7b', 1),
      ],
    });
  });
});
afterEach(() => vi.unstubAllGlobals());

const bodyOf = (path: string) => calls.find((call) => call.path.endsWith(path))?.body;

it('gives only the signing link of the person who asks', async () => {
  const { reference } = await service.prepare(request, quote.value, waiting);
  const linksFor = async (party?: 'creator' | 'counterparty') =>
    (await service.read(reference, party)).signers.map(({ signUrl }) => signUrl);
  expect(await linksFor('counterparty')).toEqual([undefined, 'https://digid.test/firma/12']);
  expect(await linksFor()).toEqual([undefined, undefined]);
});

it('prepares a document with a separate place for each person', async () => {
  const session = await service.prepare(request, quote.value, waiting);
  expect(session.status).toBe('pending');
  expect(session.signers).toEqual([
    { party: 'creator', name: 'Ana López', signUrl: 'https://digid.test/firma/11', hasSigned: false },
    // Who prepares gets its own link and nobody else's.
    { party: 'counterparty', name: 'Luis Pérez', hasSigned: true },
  ]);

  const form = bodyOf('create_doc') as FormData;
  expect(await (form.get('FileDoc') as File).slice(0, 5).text()).toBe('%PDF-');
  const sent = bodyOf('signature/send') as {
    SignatureCoordinates: string;
    Notify: boolean;
    FolioPremium: number;
  };
  expect(sent).toMatchObject({ Notify: false, FolioPremium: 0 });
  const places = JSON.parse(sent.SignatureCoordinates) as Record<string, number | string>[];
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

it('does not leave a document open when preparing it fails', async () => {
  failingPath = '/api/sdk/signature/send';
  await expect(service.prepare(request, quote.value, waiting)).rejects.toMatchObject({ code: 'rejected' });
  expect(bodyOf('document/cancel')).toMatchObject({ IdDocument: 99 });
});

it('does not leave a document open when nobody waits for its reference', async () => {
  await expect(service.prepare(request, quote.value, AbortSignal.abort())).rejects.toThrow('browser left');
  expect(bodyOf('document/cancel')).toMatchObject({ IdDocument: 99 });
});

it('limits the whole preparation and still cancels the document', async () => {
  const expired = AbortSignal.abort(new DOMException('', 'TimeoutError'));
  const answer = globalThis.fetch;
  vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => new AbortController().signal);
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    if (url.pathname.endsWith('signature/send')) throw expired.reason;
    return answer(url, init);
  });
  await expect(service.prepare(request, quote.value, waiting)).rejects.toMatchObject({ code: 'timeout' });
  expect(AbortSignal.timeout).toHaveBeenCalledWith(35_000);
  expect(bodyOf('document/cancel')).toMatchObject({ IdDocument: 99 });
  vi.restoreAllMocks();
});

it('logs the number of a document that could not be cancelled', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const answer = globalThis.fetch;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) =>
    /signature.send|document.cancel/.test(url.pathname)
      ? Response.json({ message: 'Ana López' }, { status: 500 })
      : answer(url, init),
  );
  await expect(service.prepare(request, quote.value, waiting)).rejects.toMatchObject({ code: 'unavailable' });
  expect(log.mock.calls).toEqual([
    ['{"event":"digid-orphan-document","documentId":99,"code":"unavailable"}'],
  ]);
  log.mockRestore();
});

it('invites the person of the given party only', async () => {
  const { reference } = await service.prepare(request, quote.value, waiting);
  await service.invite(reference, 'counterparty');
  expect(bodyOf('request_sign')).toMatchObject({ IdDocument: 99, IdSign: 12, email: true, whatsapp: false });
  await expect(service.invite(reference, 'guarantor')).rejects.toThrow();
});

it('never discards a document that somebody signed', async () => {
  const { reference } = await service.prepare(request, quote.value, waiting);
  await expect(service.cancel(reference)).rejects.toThrow(SigningStartedError);
  expect(bodyOf('document/cancel')).toBeUndefined();
});

it('states who lends and who owes', async () => {
  const { file } = await createAgreementDocument(request, quote.value);
  const text = await file.text();
  expect(text).toContain('Prestatario: Ana');
  expect(text).toContain('Prestamista: Luis');
});

it.each([
  ['Completado', 'completed'],
  ['Cancelado', 'cancelled'],
  ['Algo nuevo', 'pending'],
])('translates the status %s', async (status, expected) => {
  documentStatus = status;
  expect((await service.prepare(request, quote.value, waiting)).status).toBe(expected);
});
