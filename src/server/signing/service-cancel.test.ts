import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { toProblem } from './failure';
import { createReferenceCodec, InvalidReferenceError } from './reference';
import {
  bodiesOf,
  cancelled,
  change,
  fake,
  orphan,
  prepare,
  service,
  silence,
  startFakeDigid,
} from './service.fixtures';
import { SigningStartedError } from './signing-started-error';

beforeEach(startFakeDigid);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('cancels the other documents once one is cancelled, even with signatures', async () => {
  const reference = await prepare();
  change(99, { status: 'Cancelado' });
  change(100, { signed: [11] });
  expect((await service.read(reference)).status).toBe('cancelled');
  expect(cancelled()).toEqual([100]);
});

it('invites to each document that the person has not signed', async () => {
  const reference = await prepare();
  change(99, { signed: [12] });
  await service.invite(reference, 'counterparty');
  expect(bodiesOf('request_sign')).toEqual([
    { IdClient: 1, IdDocument: 100, IdSign: 12, email: true, whatsapp: false },
  ]);
  await expect(service.invite(reference, 'guarantor')).rejects.toThrow();
});

it('never discards documents when somebody signed one', async () => {
  const reference = await prepare();
  change(100, { signed: [12] });
  await expect(service.cancel(reference)).rejects.toThrow(SigningStartedError);
  expect(cancelled()).toEqual([]);
});

it('cancels every document that nobody signed, and doing it again is not a failure', async () => {
  const reference = await prepare();
  await service.cancel(reference);
  await service.cancel(reference);
  expect(cancelled()).toEqual([99, 100]);
});

it('takes a document that was already cancelled as done', async () => {
  const reference = await prepare();
  // Cancelled between asking and cancelling.
  const answer = globalThis.fetch;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) =>
    url.pathname.endsWith('document/cancel')
      ? Response.json({ message: 'Documento no encontrado' }, { status: 404 })
      : answer(url, init),
  );
  const log = silence();
  await service.cancel(reference);
  await service.close(reference);
  expect(log).not.toHaveBeenCalled();
});

it('closes what is open when the agreement ends, signed or not, but not a completed document', async () => {
  const reference = await prepare();
  change(99, { status: 'Completado', signed: [11, 12] });
  change(100, { signed: [11] });
  await service.close(reference);
  expect(cancelled()).toEqual([100]);
});

it('leaves a completed process as it is', async () => {
  const reference = await prepare();
  for (const id of [99, 100]) change(id, { status: 'Completado', signed: [11, 12] });
  await service.close(reference);
  expect(cancelled()).toEqual([]);
});

it.each(['info_document', 'document/cancel'])(
  'logs the documents it could not close when %s fails, and tries the others',
  async (path) => {
    const reference = await prepare();
    fake.calls = [];
    fake.failing = { path, call: 1, status: 500 };
    const log = silence();
    await expect(service.close(reference)).rejects.toMatchObject({ code: 'unavailable' });
    expect(log.mock.calls).toEqual([orphan(99)]);
    expect(cancelled()).toContain(100);
  },
);

it('downloads the package of the chosen document only', async () => {
  const reference = await prepare();
  // The fake answers with something that is not a ZIP: what matters is which document was asked for.
  await expect(service.download(reference, 'promissoryNote')).rejects.toMatchObject({
    code: 'invalid-response',
  });
  expect(fake.calls.at(-1)?.path).toBe('/api/ws/signature/download/100');
  const signed = { documents: [{ type: 'loanContract' as const, id: 99 }], signatoryIds: [11, 12] };
  const single = createReferenceCodec('secret').encode(signed);
  await expect(service.download(single, 'promissoryNote')).rejects.toThrow(InvalidReferenceError);
});

it('keeps a document that everybody signed although it does not read as completed yet', async () => {
  const reference = await prepare();
  change(99, { signed: [11, 12] });
  await service.close(reference);
  expect(cancelled()).toEqual([100]);
});

it('logs the name of a document that may have been created without its number arriving', async () => {
  const log = silence();
  fake.failing = { path: 'create_doc', call: 1, status: 504 };
  await expect(prepare()).rejects.toThrow();
  expect(log.mock.calls[0]?.[0]).toContain('"documentName":"YUNTOX-PRUEBA-YTX-2026-00477-');
  expect(log.mock.calls[0]?.[0]).not.toContain('Ana');
});

it('answers that a document is gone, closes the others and takes closing it again as done', async () => {
  const reference = await prepare();
  const answer = globalThis.fetch;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) =>
    url.pathname.endsWith('info_document') && url.searchParams.get('IdDocument') === '99'
      ? Response.json({ message: 'Documento no encontrado' }, { status: 404 })
      : answer(url, init),
  );
  silence();
  const failure = await service.read(reference).catch((error: unknown) => error);
  const problem = toProblem(failure);
  expect(problem.status).toBe(404);
  expect(await problem.json()).toMatchObject({ type: 'signing-not-found' });
  expect(cancelled()).toEqual([100]);
  await expect(service.close(reference)).resolves.toBeUndefined();
});
