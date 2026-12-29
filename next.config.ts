import type { NextConfig } from 'next';
import { storageOriginOf } from './src/features/agreements/domain/temporary-url';

const isDevelopment = process.env.NODE_ENV === 'development';
/** Where the browser sends and reads documents. The repository that does it reads the same variables. */
const storage = storageOriginOf(
  process.env.NEXT_PUBLIC_STORAGE_ORIGIN,
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  isDevelopment,
);

/**
 * Previews are `blob:` addresses made in the browser. Signing and payment pages are opened, not embedded or
 * fetched: DIGID is called by this server. Scripts are limited to the site and the inline ones Next.js writes
 * (node_modules/next/dist/docs, "Without Nonces"); `eval` only for the tools of `next dev`. Styles are not limited.
 */
const contentSecurityPolicy = [
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "frame-src 'self' blob:",
  "img-src 'self' blob: data:",
  // `blob:` here too: the PDF viewer of the browser reads the preview it shows.
  ["connect-src 'self' blob:", storage].filter(Boolean).join(' '),
].join('; ');

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
];

/** Nothing of these pages travels in a referrer or stays in a cache. */
const privateHeaders = [
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cache-Control', value: 'no-store' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Only the Docker image needs the self-contained server; `next start` does not support it.
  output: process.env.BUILD_STANDALONE ? 'standalone' : undefined,
  typedRoutes: true,
  images: { formats: ['image/avif', 'image/webp'] },
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    // The address of a shared or payment link is its secret. Later entries win.
    ...['/i/:token', '/pay/:path*', '/aval/:path*'].map((source) => ({
      source,
      headers: [...privateHeaders, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    })),
    // Access pages hold the phone and the password of the person.
    ...['/login', '/register/:path*', '/recover/:path*'].map((source) => ({
      source,
      headers: privateHeaders,
    })),
  ],
};

export default nextConfig;
