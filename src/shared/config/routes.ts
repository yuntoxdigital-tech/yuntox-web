import type { Route } from 'next';

const agreement = (folio: string, step = ''): Route =>
  `/agreements/${encodeURIComponent(folio)}${step}` as Route;

/** Every internal link lives here, so a path changes in one place. */
export const ROUTES = {
  landing: '/',
  login: '/login',
  recover: '/recover',
  recoverCode: '/recover/code',
  recoverPassword: '/recover/new-password',
  register: '/register',
  registerCode: '/register/code',
  registerComplete: '/register/complete',
  simulator: '/simulator',
  home: '/home',
  agreements: '/agreements',
  documents: '/documents',
  employment: '/documents/employment',
  profile: '/profile',
  agreement: (folio: string) => agreement(folio),
  protection: (folio: string) => agreement(folio, '/protection'),
  review: (folio: string) => agreement(folio, '/review'),
  edit: (folio: string) => agreement(folio, '/edit'),
  formalize: (folio: string) => agreement(folio, '/formalize'),
  counterparty: (folio: string) => agreement(folio, '/counterparty'),
  newAgreement: (query: { role?: 'lender' | 'borrower'; quick?: boolean; source?: string } = {}): Route => {
    const search = new URLSearchParams();
    if (query.role) search.set('role', query.role);
    if (query.quick) search.set('quick', '1');
    if (query.source) search.set('source', query.source);
    return `/agreements/new${search.size ? `?${search}` : ''}` as Route;
  },
} as const satisfies Record<string, Route | ((...values: never[]) => Route)>;

/** Login that comes back to the page where the session expired. */
export const loginPath = (next: string): Route => `${ROUTES.login}?next=${encodeURIComponent(next)}` as Route;
