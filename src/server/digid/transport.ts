import 'server-only';
import type { z } from 'zod';
import type { DigidConfig } from './config';
import { DigidError } from './error';
import { failureSchema } from './schemas';

const TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 300;

/** Happens with simultaneous requests of any client. The database undoes the change, so repeating it is safe. */
const isDeadlock = (error: unknown): boolean =>
  error instanceof DigidError && error.message.includes('try restarting transaction');

/** Authenticated calls whose failures always become a `DigidError`. */
export function createDigidTransport({ baseUrl, token }: Pick<DigidConfig, 'baseUrl' | 'token'>) {
  async function sendOnce(path: string, body?: FormData | object): Promise<Response> {
    const isForm = body instanceof FormData;
    const headers = new Headers({ Accept: 'application/json', Authorization: `Bearer ${token}` });
    if (body && !isForm) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      response = await fetch(new URL(path, baseUrl), {
        method: body ? 'POST' : 'GET',
        headers,
        ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new DigidError('unavailable', error instanceof Error ? error.name : 'unknown');
    }
    if (response.ok) return response;
    const failure = failureSchema.safeParse(await response.json().catch(() => null));
    throw new DigidError(
      response.status >= 500 ? 'unavailable' : 'rejected',
      `${response.status} ${failure.data ?? ''}`.trim(),
      response.status,
    );
  }

  async function send(path: string, body?: FormData | object): Promise<Response> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await sendOnce(path, body);
      } catch (error) {
        if (!isDeadlock(error) || attempt === MAX_ATTEMPTS) throw error;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    }
  }

  async function request<Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    body?: FormData | object,
  ): Promise<z.output<Schema>> {
    const response = await send(path, body);
    const result = schema.safeParse(await response.json().catch(() => null));
    if (!result.success) throw new DigidError('invalid-response', path.split('?')[0] ?? path);
    return result.data;
  }

  return { send, request };
}
