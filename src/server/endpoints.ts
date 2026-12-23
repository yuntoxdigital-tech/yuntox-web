import 'server-only';

type AuthAction = { path: string; issuesSession?: boolean };

/**
 * Upstream routes. The architecture document (Dec 1, 2026) confirms login, register/start and
 * register/verify. Every other path is an assumption until the OpenAPI contract is available, and so is
 * that register/verify answers with a session.
 */
export const AUTH_ACTIONS: Readonly<Record<string, AuthAction>> = {
  login: { path: '/auth/login', issuesSession: true },
  'register-start': { path: '/auth/register/start' },
  'register-resend': { path: '/auth/register/resend' },
  'register-verify': { path: '/auth/register/verify', issuesSession: true },
  'recovery-start': { path: '/auth/recovery/start' },
  'recovery-verify': { path: '/auth/recovery/verify' },
  'recovery-reset': { path: '/auth/recovery/reset' },
};
export const REFRESH_PATH = '/auth/refresh';
export const LOGOUT_PATH = '/auth/logout';

const FOLIO = '[A-Za-z0-9-]{1,40}';

interface AllowedRoute {
  method: string;
  pattern: RegExp;
  /** Guests can use the simulator. */
  isPublic?: boolean;
}

const ALLOWED_ROUTES: readonly AllowedRoute[] = [
  { method: 'GET', pattern: /^\/profile$/ },
  { method: 'PUT', pattern: /^\/profile$/ },
  { method: 'POST', pattern: /^\/simulations$/, isPublic: true },
  { method: 'GET', pattern: /^\/agreements$/ },
  { method: 'POST', pattern: /^\/agreements$/ },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}$`) },
  { method: 'POST', pattern: new RegExp(`^/agreements/${FOLIO}/commands$`) },
];

/** Only listed operations reach the API, so the proxy cannot be used to probe other endpoints. */
export const findRoute = (method: string, path: string): AllowedRoute | undefined =>
  ALLOWED_ROUTES.find((route) => route.method === method && route.pattern.test(path));
