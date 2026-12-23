import 'server-only';
import type { z } from 'zod';
import { bufferResponse } from '@/shared/http/buffer-response';
import type { DigidConfig } from './config';
import { DigidError } from './error';
import { toFailureMessage } from './response-mapper';
import { failureResponseSchema } from './responses';

const TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 300;

const serviceOf = (path: string): string => path.split('?')[0] ?? path;

/** Happens with simultaneous requests of any client. The database undoes the change, so repeating it is safe. */
const isDeadlock = (error: unknown): boolean =>
  error instanceof DigidError && error.message.includes('try restarting transaction');

function toConnectionError(error: unknown, service: string): DigidError {
  const reason = error instanceof Error ? error.name : 'unknown';
  return new DigidError(reason === 'TimeoutError' ? 'timeout' : 'unavailable', reason, { service, reason });
}

/** Authenticated calls whose failures always become a `DigidError`. A deadline limits several calls together. */
export function createDigidTransport(
  { baseUrl, token }: Pick<DigidConfig, 'baseUrl' | 'token'>,
  deadline?: AbortSignal,
) {
  async function sendOnce(path: string, body?: FormData | object): Promise<Response> {
    const service = serviceOf(path);
    const isForm = body instanceof FormData;
    const headers = new Headers({ Accept: 'application/json', Authorization: `Bearer ${token}` });
    if (body && !isForm) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      const limit = AbortSignal.timeout(TIMEOUT_MS);
      const answer = await fetch(new URL(path, baseUrl), {
        method: body ? 'POST' : 'GET',
        headers,
        ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
        redirect: 'error',
        cache: 'no-store',
        signal: deadline ? AbortSignal.any([limit, deadline]) : limit,
      });
      response = await bufferResponse(answer);
    } catch (error) {
      throw toConnectionError(error, service);
    }
    if (response.ok) return response;
    const failure = failureResponseSchema.safeParse(await response.json().catch(() => null)).data ?? {};
    throw new DigidError(
      response.status >= 500 ? 'unavailable' : 'rejected',
      `${response.status} ${toFailureMessage(failure)}`.trim(),
      { service, status: response.status },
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
    const payload: unknown = await response.json().catch(() => null);
    const failure = failureResponseSchema.safeParse(payload).data ?? {};
    if (failure.success === false || failure.Success === false) {
      throw new DigidError('rejected', toFailureMessage(failure), {
        service: serviceOf(path),
        status: response.status,
      });
    }
    const result = schema.safeParse(payload);
    if (!result.success) {
      throw new DigidError('invalid-response', serviceOf(path), { service: serviceOf(path) });
    }
    return result.data;
  }

  return { send, request };
}
