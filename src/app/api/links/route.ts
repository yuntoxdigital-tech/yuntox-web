import { cookies } from 'next/headers';
import { z } from 'zod';
import { LINK_PATH } from '@/server/endpoints';
import { isToken } from '@/shared/lib/token';
import { readJsonBody } from '@/server/json-body';
import { problem } from '@/server/problem';
import { isSameOrigin } from '@/server/same-origin';
import { readAccount } from '@/server/session';
import { callUpstream, relay } from '@/server/upstream';
import { ACCESS_COOKIE } from '@/shared/config/session';
import { ACCOUNT_HEADER } from '@/shared/lib/opened-account';

const bodySchema = z.object({
  token: z.string().refine(isToken),
  asGuest: z.boolean().optional(),
});

/** The only operation about an agreement that a person without a session can ask for. */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return problem(403, 'cross-origin-request');
  const body = await readJsonBody(request, bodySchema);
  if (!body) return Response.json({ state: 'invalid' }, { headers: { 'Cache-Control': 'no-store' } });
  const { token, asGuest } = body;
  const accessToken = asGuest ? undefined : (await cookies()).get(ACCESS_COOKIE)?.value;
  // A tab opened by somebody else must not read the proposal of this session.
  const expected = request.headers.get(ACCOUNT_HEADER);
  if (accessToken && expected && expected !== (await readAccount())) return problem(401, 'account-changed');
  return relay(
    await callUpstream(LINK_PATH, {
      method: 'POST',
      body: JSON.stringify({ token }),
      ...(accessToken ? { accessToken } : {}),
    }),
  );
}
