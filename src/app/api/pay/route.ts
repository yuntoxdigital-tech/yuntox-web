import { z } from 'zod';
import { PAYMENT_PATHS } from '@/server/endpoints';
import { isToken } from '@/shared/lib/token';
import { readJsonBody } from '@/server/json-body';
import { problem } from '@/server/problem';
import { isSameOrigin } from '@/server/same-origin';
import { callUpstream, relay } from '@/server/upstream';

const bodySchema = z.object({
  action: z.enum(['resolve', 'checkout']),
  token: z.string().refine(isToken),
});

/** For who holds a payment link. The session is not sent: the page works without one. */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return problem(403, 'cross-origin-request');
  const body = await readJsonBody(request, bodySchema);
  if (!body) return Response.json({ state: 'invalid' }, { headers: { 'Cache-Control': 'no-store' } });
  const { action, token } = body;
  return relay(
    await callUpstream(PAYMENT_PATHS[action], {
      method: 'POST',
      body: JSON.stringify({ token }),
      idempotencyKey: request.headers.get('idempotency-key'),
    }),
  );
}
