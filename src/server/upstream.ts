import 'server-only';
import { bufferResponse } from '@/shared/http/buffer-response';
import { problem } from './problem';
import { secureUrlSchema } from './secure-url';

const TIMEOUT_MS = 12_000;

/** Never add bodies, tokens or phone numbers here. */
const logFailure = (method: string, path: string, reason: string): void =>
  console.error(JSON.stringify({ event: 'upstream-failure', method, path: path.split('?')[0], reason }));

interface UpstreamRequest {
  method: string;
  body?: string;
  accessToken?: string;
  idempotencyKey?: string | null;
}

export async function callUpstream(path: string, options: UpstreamRequest): Promise<Response> {
  const baseUrl = secureUrlSchema.parse(process.env.API_BASE_URL);
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body) headers.set('Content-Type', 'application/json');
  if (options.accessToken) headers.set('Authorization', `Bearer ${options.accessToken}`);
  if (options.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey);

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: options.method,
      headers,
      ...(options.body ? { body: options.body } : {}),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status >= 500) logFailure(options.method, path, String(response.status));
    return await bufferResponse(response);
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    logFailure(options.method, path, error instanceof Error ? error.name : 'unknown');
    return timedOut ? problem(504, 'upstream-timeout') : problem(502, 'upstream-unavailable');
  }
}

/** Anything else could be opened as a page of this site. */
const relayedType = (type: string | null): string => (type?.includes('json') ? type : 'application/json');

/** Copies status and body only: upstream headers such as Set-Cookie never reach the browser. */
export async function relay(upstream: Response): Promise<Response> {
  if (upstream.status === 204) return new Response(null, { status: 204 });
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: {
      'Content-Type': relayedType(upstream.headers.get('content-type')),
      'Cache-Control': 'no-store',
    },
  });
}
