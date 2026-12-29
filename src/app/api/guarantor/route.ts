import { cookies } from 'next/headers';
import { z } from 'zod';
import { GUARANTOR_PATH } from '@/server/endpoints';
import { isToken } from '@/shared/lib/token';
import { readJsonBody } from '@/server/json-body';
import { problem } from '@/server/problem';
import { isSameOrigin } from '@/server/same-origin';
import { readAccount } from '@/server/session';
import { callUpstream, relay } from '@/server/upstream';
import { ACCESS_COOKIE } from '@/shared/config/session';
import { ACCOUNT_HEADER } from '@/shared/lib/opened-account';
import { COUNTRY_CODE, isPhone } from '@/shared/lib/phone';

const bodySchema = z.object({
  action: z.enum(['resolve', 'code', 'verify', 'summary', 'respond', 'account']),
  token: z.string().refine(isToken),
  asGuest: z.boolean().optional(),
  proof: z.string().max(2048).optional(),
  phone: z.string().refine(isPhone).optional(),
  code: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
  version: z.number().int().optional(),
  updatedAt: z.string().max(40).optional(),
  termsVersion: z.string().max(20).optional(),
  answer: z
    .object({ type: z.enum(['accept', 'decline']), reason: z.enum(['cannot', 'info', 'other']).optional() })
    .optional(),
});

/** For who holds the link of a guarantor. It works without a session, and uses it when there is one. */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return problem(403, 'cross-origin-request');
  const body = await readJsonBody(request, bodySchema);
  // A link that arrived cut reads as any other that does not work.
  if (!body) return Response.json({ state: 'invalid' }, { headers: { 'Cache-Control': 'no-store' } });
  const { action, phone, asGuest, ...rest } = body;
  const accessToken = asGuest ? undefined : (await cookies()).get(ACCESS_COOKIE)?.value;
  const expected = request.headers.get(ACCOUNT_HEADER);
  if (accessToken && expected && expected !== (await readAccount())) return problem(401, 'account-changed');
  return relay(
    await callUpstream(`${GUARANTOR_PATH}/${action}`, {
      method: 'POST',
      body: JSON.stringify({ ...rest, ...(phone ? { phone: `${COUNTRY_CODE}${phone}` } : {}) }),
      idempotencyKey: request.headers.get('idempotency-key'),
      ...(accessToken ? { accessToken } : {}),
    }),
  );
}
