import 'server-only';
import { isIP } from 'node:net';
import { headers as incomingHeaders } from 'next/headers';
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

/**
 * The API sees every request coming from this server, so it could not limit attempts by person. The address is
 * taken only from the header named in CLIENT_IP_HEADER, which the proxy in front must overwrite.
 */
async function clientAddress(): Promise<string | null> {
  const name = process.env.CLIENT_IP_HEADER;
  if (!name) return null;
  const value = (await incomingHeaders()).get(name)?.trim() ?? '';
  // A list means that something appended to what the browser sent: nothing in it can be trusted.
  return isIP(value) ? value : null;
}

export async function callUpstream(path: string, options: UpstreamRequest): Promise<Response> {
  const baseUrl = secureUrlSchema.parse(process.env.API_BASE_URL);
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body) headers.set('Content-Type', 'application/json');
  if (options.accessToken) headers.set('Authorization', `Bearer ${options.accessToken}`);
  if (options.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey);
  const address = await clientAddress();
  if (address) headers.set('X-Forwarded-For', address);

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: options.method,
      headers,
      ...(options.body ? { body: options.body } : {}),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status < 500) return await bufferResponse(response);
    // What the API says when it breaks is for its logs: it never reaches the browser.
    logFailure(options.method, path, String(response.status));
    return problem(response.status, 'upstream-unavailable');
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
