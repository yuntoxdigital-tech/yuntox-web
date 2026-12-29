import { cookies } from 'next/headers';
import { findRoute } from '@/server/endpoints';
import { readBody } from '@/server/request-body';
import { problem } from '@/server/problem';
import { isSameOrigin } from '@/server/same-origin';
import { readAccount } from '@/server/session';
import { callUpstream, relay } from '@/server/upstream';
import { ACCESS_COOKIE } from '@/shared/config/session';
import { ACCOUNT_HEADER } from '@/shared/lib/opened-account';

async function forward(request: Request, context: RouteContext<'/api/bff/[...path]'>): Promise<Response> {
  const isRead = request.method === 'GET';
  if (!isRead && !isSameOrigin(request)) return problem(403, 'cross-origin-request');

  const path = `/${(await context.params).path.join('/')}`;
  if (!findRoute(request.method, path)) return problem(404, 'unknown-route');

  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) return problem(401, 'session-expired');

  // A tab opened by somebody else must not act on this session.
  const expected = request.headers.get(ACCOUNT_HEADER);
  if (expected && expected !== (await readAccount())) return problem(401, 'account-changed');

  const body = isRead ? '' : await readBody(request);
  if (body === null) return problem(413, 'body-too-large');

  return relay(
    await callUpstream(isRead ? path + new URL(request.url).search : path, {
      method: request.method,
      accessToken,
      idempotencyKey: request.headers.get('idempotency-key'),
      ...(body ? { body } : {}),
    }),
  );
}

export { forward as GET, forward as POST, forward as PUT };
