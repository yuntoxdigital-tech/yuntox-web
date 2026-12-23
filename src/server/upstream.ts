import 'server-only';
import { z } from 'zod';

const TIMEOUT_MS = 12_000;

export const problem = (status: number, type: string): Response =>
  Response.json({ type, status }, { status, headers: { 'Content-Type': 'application/problem+json' } });

/** Browsers always send Origin on cross-site writes, so a mismatch is a forged request. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get('host');
}

interface UpstreamRequest {
  method: string;
  body?: string;
  accessToken?: string;
  idempotencyKey?: string | null;
}

export async function callUpstream(path: string, options: UpstreamRequest): Promise<Response> {
  const baseUrl = z.url().parse(process.env.API_BASE_URL);
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body) headers.set('Content-Type', 'application/json');
  if (options.accessToken) headers.set('Authorization', `Bearer ${options.accessToken}`);
  if (options.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey);

  try {
    return await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: options.method,
      headers,
      ...(options.body ? { body: options.body } : {}),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    return timedOut ? problem(504, 'upstream-timeout') : problem(502, 'upstream-unavailable');
  }
}

/** Copies status and body only: upstream headers such as Set-Cookie never reach the browser. */
export async function relay(upstream: Response): Promise<Response> {
  if (upstream.status === 204) return new Response(null, { status: 204 });
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
