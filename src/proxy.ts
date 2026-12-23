import { NextResponse, type NextRequest } from 'next/server';
import { CURRENT_ACCOUNT_COOKIE } from '@/shared/config/session';

/** Optimistic redirect only. The workspace layout and the API verify the session again. */
export function proxy(request: NextRequest): NextResponse {
  if (request.cookies.has(CURRENT_ACCOUNT_COOKIE)) return NextResponse.next();
  const login = new URL('/login', request.url);
  login.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/home/:path*', '/agreements/:path*', '/documents/:path*', '/profile/:path*'],
};
