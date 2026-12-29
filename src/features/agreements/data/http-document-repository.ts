import { z } from 'zod';
import { SITE_URL } from '@/shared/config/env';
import { apiRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import type { DocumentRepository, UploadOptions } from '../domain/document-repository';
import { cleanName, SIGNATURE_BYTES, sniffType } from '../domain/documents';
import { isTemporaryUrl, storageOriginOf } from '../domain/temporary-url';

const UPLOAD_TIMEOUT_MS = 120_000;
const READ_TIMEOUT_MS = 60_000;
/** The same value opens the Content-Security-Policy in next.config.ts. */
const STORAGE_ORIGIN = storageOriginOf(
  process.env.NEXT_PUBLIC_STORAGE_ORIGIN,
  SITE_URL,
  process.env.NODE_ENV !== 'production',
);

const ticketSchema = z.object({
  id: z.string().min(1),
  uploadUrl: z.url(),
  headers: z.record(z.string(), z.string()).nullish(),
});
const addressSchema = z.object({ url: z.url() });

const path = (folio: string) => `/agreements/${encodeURIComponent(folio)}/documents`;

function checked(url: string): string {
  if (!isTemporaryUrl(url, STORAGE_ORIGIN)) throw new AppError('unexpected', 'invalid-response');
  return url;
}

/** XMLHttpRequest because fetch cannot report how much was sent. No cookies or session go with it. */
function put(
  url: string,
  file: Blob,
  headers: Record<string, string>,
  { onProgress, signal }: UploadOptions,
): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort, { once: true });
    request.open('PUT', url);
    request.timeout = UPLOAD_TIMEOUT_MS;
    for (const [name, value] of Object.entries({ 'Content-Type': file.type, ...headers }))
      request.setRequestHeader(name, value);
    request.upload.onprogress = ({ loaded, total }) => onProgress(total ? loaded / total : 0);
    request.onload = () =>
      request.status >= 200 && request.status < 300 ? resolve() : reject(new AppError('unavailable'));
    request.onerror = () => reject(new AppError('network'));
    request.ontimeout = () => reject(new AppError('timeout'));
    request.onabort = () => reject(signal.reason);
    request.onloadend = () => signal.removeEventListener('abort', abort);
    request.send(file);
  });
}

/**
 * The type a file of the storage is read with is the one of its content, never the one it was served with, so
 * it cannot be opened as a page of this site. Anything else is refused.
 */
async function typedByContent(blob: Blob): Promise<Blob> {
  const type = sniffType(new Uint8Array(await blob.slice(0, SIGNATURE_BYTES).arrayBuffer()));
  if (!type) throw new AppError('unexpected', 'invalid-response');
  return new Blob([blob], { type });
}

/** Reads a temporary address of the storage, checked and without cookies or session. */
export async function readStored(url: string, signal?: AbortSignal): Promise<Blob> {
  const address = checked(url);
  const timeout = AbortSignal.timeout(READ_TIMEOUT_MS);
  try {
    const response = await fetch(address, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      // A redirect would leave the storage that was checked.
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new AppError('notFound');
    return await typedByContent(await response.blob());
  } catch (error) {
    if (error instanceof AppError || signal?.aborted) throw error;
    throw new AppError(timeout.aborted ? 'timeout' : 'network');
  }
}

/** Assumed contract: the API gives temporary addresses, so no file goes through this web server. */
export const httpDocumentRepository: DocumentRepository = {
  async upload(folio, safeguard, file, options) {
    // The type is what the content is, whatever the name or the browser say.
    const type = sniffType(new Uint8Array(await file.slice(0, SIGNATURE_BYTES).arrayBuffer()));
    if (!type) throw new AppError('validation');
    const name = cleanName(file.name.slice(-100));
    const { id, uploadUrl, headers } = await apiRequest(path(folio), {
      method: 'POST',
      body: { safeguard, name, type, size: file.size },
      schema: ticketSchema,
      signal: options.signal,
    });
    await put(checked(uploadUrl), new Blob([file], { type }), headers ?? {}, options);
    return { id, name, type, size: file.size };
  },
  async open(folio, id, signal) {
    const { url } = await apiRequest(`${path(folio)}/${encodeURIComponent(id)}`, {
      schema: addressSchema,
      ...(signal ? { signal } : {}),
    });
    return readStored(url, signal);
  },
  // The API removes what a command replaces.
  discard: async () => undefined,
};
