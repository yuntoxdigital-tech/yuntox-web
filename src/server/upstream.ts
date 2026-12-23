import 'server-only';
import { z } from 'zod';
import { SITE_URL } from '@/shared/config/env';

const TIMEOUT_MS = 12_000;

/** Tokens travel in this connection, so plain http is for this computer only. */
const baseUrlSchema = z
  .url()
  .refine((url) => new URL(url).protocol === 'https:' || new URL(url).hostname === 'localhost');

export const problem = (status: number, type: string): Response =>
  Response.json({ type, status }, { status, headers: { 'Content-Type': 'application/problem+json' } });

/**
 * Browsers always send Origin on cross-site writes, so a mismatch is a forged request. The public origin is
 * accepted too, because a reverse proxy may replace the Host header.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null || !URL.canParse(origin)) return false;
  return origin === new URL(SITE_URL).origin || new URL(origin).host === request.headers.get('host');
}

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
  const baseUrl = baseUrlSchema.parse(process.env.API_BASE_URL);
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
    return response;
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    logFailure(options.method, path, error instanceof Error ? error.name : 'unknown');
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
