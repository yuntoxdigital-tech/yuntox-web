import { z } from 'zod';
import { AppError, type AppErrorKind } from './app-error';

const TIMEOUT_MS = 15_000;
const REFRESH_LOCK = 'yuntox-session-refresh';

interface RequestOptions<Schema extends z.ZodType> {
  method?: 'GET' | 'POST' | 'PUT';
  body?: unknown;
  schema: Schema;
  signal?: AbortSignal;
  /** Required by the API for operations that create or charge. Reuse the same key when retrying. */
  idempotencyKey?: string;
}

/** Problem Details (RFC 9457). */
const problemSchema = z.object({ type: z.string().optional() });

const KIND_BY_STATUS: Record<number, AppErrorKind> = {
  400: 'validation',
  401: 'unauthorized',
  403: 'unauthorized',
  404: 'notFound',
  409: 'conflict',
  412: 'conflict',
  422: 'validation',
  504: 'timeout',
};

async function send(path: string, init: RequestInit, signal?: AbortSignal): Promise<Response> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  try {
    return await fetch(path, { ...init, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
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

/** Tabs share the rotating refresh token, so only one of them may use it at a time. */
const refreshSession = (): Promise<boolean> =>
  navigator.locks.request(REFRESH_LOCK, async () => (await send('/api/auth/refresh', { method: 'POST' })).ok);

async function request<Schema extends z.ZodType>(
  path: string,
  { method = 'GET', body, schema, signal, idempotencyKey }: RequestOptions<Schema>,
  canRefresh: boolean,
): Promise<z.infer<Schema>> {
  const init: RequestInit = {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };

  let response = await send(path, init, signal);
  if (response.status === 401 && canRefresh && (await refreshSession())) {
    response = await send(path, init, signal);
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
