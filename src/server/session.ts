import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  ACCESS_COOKIE,
  ACCOUNT_COOKIE,
  CURRENT_ACCOUNT_COOKIE,
  REFRESH_COOKIE,
} from '@/shared/config/session';
import { isPhone } from '@/shared/lib/phone';

const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/** Assumed response of the login, verification and refresh endpoints. */
export const tokensSchema = z.object({ accessToken: z.string().min(1), refreshToken: z.string().min(1) });
type Tokens = z.infer<typeof tokensSchema>;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: REFRESH_MAX_AGE_SECONDS,
} as const;

export async function saveSession(tokens: Tokens, phone?: string): Promise<void> {
  const store = await cookies();
  store.set(ACCESS_COOKIE, tokens.accessToken, cookieOptions);
  store.set(REFRESH_COOKIE, tokens.refreshToken, cookieOptions);
  if (phone) store.set(ACCOUNT_COOKIE, phone, cookieOptions);
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  // Not `delete`: browsers ignore a change to a prefixed cookie that lacks its secure attributes.
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, ACCOUNT_COOKIE]) {
    store.set(name, '', { ...cookieOptions, maxAge: 0 });
  }
}

/** Signed-in phone for rendering. Authorization always belongs to the API. */
export async function readAccount(): Promise<string | null> {
  const phone = (await cookies()).get(CURRENT_ACCOUNT_COOKIE)?.value ?? '';
  return isPhone(phone) ? phone : null;
}
