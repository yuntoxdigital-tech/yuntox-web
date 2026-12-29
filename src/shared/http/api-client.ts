import { z } from 'zod';
import { ACCOUNT_HEADER, openedAccount } from '../lib/opened-account';
import { SESSION_LOST } from '@/shared/lib/session-lost';
import { AppError, type AppErrorKind } from './app-error';
import { bufferResponse } from './buffer-response';

const TIMEOUT_MS = 15_000;
const REFRESH_LOCK = 'yuntox-session-refresh';

interface RequestOptions<Schema extends z.ZodType> {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  schema: Schema;
  signal?: AbortSignal;
  /** Required by the API for operations that create or charge. Reuse the same key when retrying. */
  idempotencyKey?: string;
  timeoutMs?: number;
}

/** Problem Details (RFC 9457). */
const problemSchema = z.object({ type: z.string().optional() });

const KIND_BY_STATUS: Record<number, AppErrorKind> = {
  400: 'validation',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'notFound',
  409: 'conflict',
  412: 'conflict',
  422: 'validation',
  429: 'tooManyRequests',
  502: 'unavailable',
  503: 'unavailable',
  504: 'timeout',
};

async function send(
  path: string,
  init: RequestInit,
  {
    signal,
    timeoutMs = TIMEOUT_MS,
  }: { signal?: AbortSignal | undefined; timeoutMs?: number | undefined } = {},
): Promise<Response> {
  const timeout = AbortSignal.timeout(timeoutMs);
  try {
    const limit = signal ? AbortSignal.any([signal, timeout]) : timeout;
    return await bufferResponse(await fetch(path, { ...init, signal: limit }));
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new AppError(timeout.aborted ? 'timeout' : 'network');
  }
}

async function toAppError(response: Response): Promise<AppError> {
  const problem = problemSchema.safeParse(await response.json().catch(() => null));
  const code = problem.data?.type?.split('/').at(-1);
  return new AppError(KIND_BY_STATUS[response.status] ?? 'unexpected', code);
}

async function renewTokens(): Promise<boolean> {
  const response = await send('/api/auth/refresh', { method: 'POST' });
  if (response.ok) return true;
  if (response.status === 401) {
    // There is nobody listening outside a browser.
    globalThis.dispatchEvent?.(new Event(SESSION_LOST));
    return false;
  }
  throw await toAppError(response);
}

let ongoingRefresh: Promise<boolean> | null = null;

/** The refresh token rotates: requests of one tab share a renewal and the lock keeps tabs apart. */
const refreshSession = (): Promise<boolean> =>
  (ongoingRefresh ??= navigator.locks.request(REFRESH_LOCK, renewTokens).finally(() => {
    ongoingRefresh = null;
  }));

async function request<Schema extends z.ZodType>(
  path: string,
  { method = 'GET', body, schema, signal, idempotencyKey, timeoutMs }: RequestOptions<Schema>,
  canRefresh: boolean,
): Promise<z.infer<Schema>> {
  // In a header, never in the address: the server compares it with the session.
  const account = openedAccount();
  const init: RequestInit = {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      ...(account ? { [ACCOUNT_HEADER]: account } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };

  let response = await send(path, init, { signal, timeoutMs });
  if (response.status === 401 && canRefresh && (await refreshSession())) {
    response = await send(path, init, { signal, timeoutMs });
  }
  if (!response.ok) throw await toAppError(response);

  const payload: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new AppError('unexpected', 'invalid-response');
  return parsed.data;
}

/** Calls the business API through the server proxy, renewing the session once when it expired. */
export const apiRequest = <Schema extends z.ZodType>(path: string, options: RequestOptions<Schema>) =>
  request(`/api/bff${path}`, options, true);

/** Calls the session endpoints, where a 401 means wrong credentials instead of an expired session. */
export const authRequest = <Schema extends z.ZodType>(action: string, options: RequestOptions<Schema>) =>
  request(`/api/auth/${action}`, { method: 'POST', ...options }, false);

/** Calls an operation that this server resolves by itself. */
export const serverRequest = <Schema extends z.ZodType>(path: string, options: RequestOptions<Schema>) =>
  request(`/api${path}`, options, false);

/** Like `serverRequest`, for an operation of this server that uses the session when there is one. */
export const sessionRequest = <Schema extends z.ZodType>(path: string, options: RequestOptions<Schema>) =>
  request(`/api${path}`, options, true);

export async function serverFile(path: string, timeoutMs?: number): Promise<Blob> {
  const response = await send(`/api${path}`, {}, { timeoutMs });
  if (!response.ok) throw await toAppError(response);
  return response.blob();
}
