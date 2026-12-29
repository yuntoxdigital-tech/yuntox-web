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
  // For who already confirmed its phone on an invitation: no second code.
  'register-guarantor': { path: '/auth/register/guarantor', issuesSession: true },
  'recovery-start': { path: '/auth/recovery/start' },
  'recovery-verify': { path: '/auth/recovery/verify' },
  'recovery-reset': { path: '/auth/recovery/reset' },
};
export const REFRESH_PATH = '/auth/refresh';
export const LOGOUT_PATH = '/auth/logout';
/** Answers without a session too. The token travels in the body. */
export const LINK_PATH = '/links/resolve';

/** The link of a guarantor: it works without a session, and the API checks token and confirmed phone. */
export const GUARANTOR_PATH = '/guarantor-links';

/** Asked without a session: the token of the payment link is all they take. */
export const PAYMENT_PATHS = { resolve: '/payments/resolve', checkout: '/payments/checkout' } as const;

const FOLIO = '[A-Za-z0-9-]{1,40}';
const FILE_ID = '[A-Za-z0-9_-]{1,80}';

interface AllowedRoute {
  method: string;
  pattern: RegExp;
}

const ALLOWED_ROUTES: readonly AllowedRoute[] = [
  { method: 'GET', pattern: /^\/profile$/ },
  { method: 'PUT', pattern: /^\/profile$/ },
  { method: 'GET', pattern: /^\/agreements$/ },
  { method: 'POST', pattern: /^\/agreements$/ },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}$`) },
  { method: 'POST', pattern: new RegExp(`^/agreements/${FOLIO}/commands$`) },
  { method: 'POST', pattern: new RegExp(`^/agreements/${FOLIO}/link$`) },
  { method: 'POST', pattern: new RegExp(`^/agreements/${FOLIO}/link/channels$`) },
  // Only addresses and data: files never go through this server.
  { method: 'POST', pattern: new RegExp(`^/agreements/${FOLIO}/documents$`) },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}/documents/${FILE_ID}$`) },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}/payment$`) },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}/signing$`) },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}/signing/documents/${FILE_ID}$`) },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}/signed-documents$`) },
  { method: 'GET', pattern: new RegExp(`^/agreements/${FOLIO}/signed-documents/${FILE_ID}$`) },
  { method: 'POST', pattern: new RegExp(`^/agreements/${FOLIO}/payment-email$`) },
  { method: 'POST', pattern: /^\/links\/respond$/ },
  { method: 'GET', pattern: /^\/notices$/ },
  { method: 'POST', pattern: /^\/notices\/read$/ },
  { method: 'GET', pattern: /^\/consents$/ },
  { method: 'POST', pattern: /^\/consents$/ },
  { method: 'POST', pattern: /^\/consents\/identity\/revoke$/ },
];

/** Only listed operations reach the API, so the proxy cannot be used to probe other endpoints. */
export const findRoute = (method: string, path: string): AllowedRoute | undefined =>
  ALLOWED_ROUTES.find((route) => route.method === method && route.pattern.test(path));
