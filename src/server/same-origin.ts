import 'server-only';
import { SITE_URL } from '@/shared/config/env';

/**
 * Browsers always send Origin on cross-site writes, so a mismatch is a forged request. The public origin is
 * accepted too, because a reverse proxy may replace the Host header.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null || !URL.canParse(origin)) return false;
  return origin === new URL(SITE_URL).origin || new URL(origin).host === request.headers.get('host');
}
