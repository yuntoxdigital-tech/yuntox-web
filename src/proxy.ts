import { NextResponse, type NextRequest } from 'next/server';
import { CURRENT_ACCOUNT_COOKIE } from '@/shared/config/session';

function isDecodable(path: string): boolean {
  try {
    decodeURIComponent(path);
    return true;
  } catch {
    return false;
  }
}

/** Optimistic redirect only. The workspace layout and the API verify the session again. */
export function proxy(request: NextRequest): NextResponse {
  // Next.js answers 500 when a dynamic segment is badly encoded.
  const { pathname } = request.nextUrl;
  if (!isDecodable(pathname)) return NextResponse.rewrite(new URL('/not-found', request.url));
  // A shared link opens without a session, and every route of the server checks it on its own.
  // A payment link opens without a session too.
  const isOpen = ['/i/', '/pay/', '/aval/', '/api/'].some((start) => pathname.startsWith(start));
  if (isOpen || request.cookies.has(CURRENT_ACCOUNT_COOKIE)) return NextResponse.next();
  const login = new URL('/login', request.url);
  login.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    '/home/:path*',
    '/agreements/:path*',
    '/documents/:path*',
    '/profile/:path*',
    '/notifications/:path*',
    '/i/:path*',
    '/pay/:path*',
    '/aval/:path*',
    '/api/:path*',
  ],
};
