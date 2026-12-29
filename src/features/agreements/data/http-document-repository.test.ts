import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { DocumentRepository } from '../domain/document-repository';

const STORAGE = 'https://files.example';
let repository: DocumentRepository;

beforeAll(async () => {
  vi.stubEnv('NEXT_PUBLIC_STORAGE_ORIGIN', STORAGE);
  ({ httpDocumentRepository: repository } = await import('./http-document-repository'));
});
afterEach(() => vi.unstubAllGlobals());

it('declares, sends and records the type that the content has, not the one of the name', async () => {
  const calls: unknown[] = [];
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    calls.push(JSON.parse(String(init.body)));
    return Response.json({ id: 'f', uploadUrl: `${STORAGE}/f` });
  });
  vi.stubGlobal(
    'XMLHttpRequest',
    class {
      status = 200;
      upload = {};
      onload = () => {};
      onloadend = () => {};
      open() {}
      setRequestHeader(name: string, value: string) {
        calls.push([name, value]);
      }
      send(body: Blob) {
        calls.push(body.type);
        this.onload();
        this.onloadend();
      }
    },
  );
  const file = new File(['%PDF-1.7'], 'recibo.pdf', { type: 'image/png' });
  const saved = await repository.upload('YTX-1', 'proofOfAddress', file, {
    onProgress: () => {},
    signal: new AbortController().signal,
  });
  expect(saved.type).toBe('application/pdf');
  expect(calls).toEqual([
    expect.objectContaining({ type: 'application/pdf' }),
    ['Content-Type', 'application/pdf'],
    'application/pdf',
  ]);
});

it('reads without following redirects, with a time limit, and only from the storage', async () => {
  let url = `${STORAGE}/f`;
  let init: RequestInit = {};
  vi.stubGlobal('fetch', async (path: string, options: RequestInit) => {
    if (path.startsWith('/api/')) return Response.json({ url });
    init = options;
    return new Response('%PDF-');
  });
  await repository.open('YTX-1', 'f');
  expect(init.redirect).toBe('error');
  expect(init.signal).toBeInstanceOf(AbortSignal);
  expect((await repository.open('YTX-1', 'f')).type).toBe('application/pdf');
  url = 'https://other.example/f';
  await expect(repository.open('YTX-1', 'f')).rejects.toMatchObject({ code: 'invalid-response' });
});

it('takes the type from the content and refuses what it does not know', async () => {
  vi.stubGlobal('fetch', async (path: string) =>
    path.startsWith('/api/')
      ? Response.json({ url: `${STORAGE}/f` })
      : new Response('<script>alert(1)</script>', { headers: { 'Content-Type': 'text/html' } }),
  );
  await expect(repository.open('YTX-1', 'f')).rejects.toMatchObject({ code: 'invalid-response' });
});
