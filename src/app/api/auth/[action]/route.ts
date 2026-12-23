import { cookies } from 'next/headers';
import { z } from 'zod';
import { AUTH_ACTIONS, LOGOUT_PATH, REFRESH_PATH } from '@/server/endpoints';
import { readBody } from '@/server/request-body';
import { clearSession, saveSession, tokensSchema } from '@/server/session';
import { problem } from '@/server/problem';
import { isSameOrigin } from '@/server/same-origin';
import { callUpstream, relay } from '@/server/upstream';
import { ACCESS_COOKIE, ACCOUNT_COOKIE, REFRESH_COOKIE } from '@/shared/config/session';
import { COUNTRY_CODE, isPhone } from '@/shared/lib/phone';

const NO_CONTENT = 204;
const bodySchema = z.looseObject({ phone: z.string().refine(isPhone).optional() });
const REJECTED_TOKEN_STATUSES = [400, 401, 403];

function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return null;
  }
}

async function storeTokens(upstream: Response, phone?: string): Promise<Response> {
  const tokens = tokensSchema.safeParse(await upstream.json().catch(() => null));
  if (!tokens.success) return problem(502, 'invalid-upstream-response');
  await saveSession(tokens.data, phone);
  return new Response(null, { status: NO_CONTENT });
}

async function refresh(): Promise<Response> {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    await clearSession();
    return problem(401, 'session-expired');
  }
  const upstream = await callUpstream(REFRESH_PATH, {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  if (upstream.ok) return storeTokens(upstream, store.get(ACCOUNT_COOKIE)?.value);
  // A server failure must not sign the user out; only a rejected token does.
  if (!REJECTED_TOKEN_STATUSES.includes(upstream.status)) return relay(upstream);
  await clearSession();
  return problem(401, 'session-expired');
}

async function logout(): Promise<Response> {
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await callUpstream(LOGOUT_PATH, {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
      ...(accessToken ? { accessToken } : {}),
    });
  }
  await clearSession();
  return new Response(null, { status: NO_CONTENT });
}

async function forward(action: string, request: Request): Promise<Response> {
  const target = Object.hasOwn(AUTH_ACTIONS, action) ? AUTH_ACTIONS[action] : undefined;
  if (!target) return problem(404, 'unknown-action');

  const body = bodySchema.safeParse(parseJson(await readBody(request)));
  if (!body.success) return problem(400, 'invalid-body');
  const { phone } = body.data;
  if (target.issuesSession && !phone) return problem(400, 'invalid-phone');

  const payload = phone ? { ...body.data, phone: `${COUNTRY_CODE}${phone}` } : body.data;
  const upstream = await callUpstream(target.path, { method: 'POST', body: JSON.stringify(payload) });
  return upstream.ok && target.issuesSession ? storeTokens(upstream, phone) : relay(upstream);
}

export async function POST(request: Request, context: RouteContext<'/api/auth/[action]'>): Promise<Response> {
  if (!isSameOrigin(request)) return problem(403, 'cross-origin-request');
  const { action } = await context.params;
  if (action === 'refresh') return refresh();
  if (action === 'logout') return logout();
  return forward(action, request);
}
