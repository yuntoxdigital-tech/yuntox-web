import { z } from 'zod';

/** Next.js inlines NEXT_PUBLIC_ variables only when they are read by their literal name. */
/** A value that is neither stops the application here. */
const publicEnv = z
  .object({
    apiMode: z.enum(['demo', 'http']).default('demo'),
    siteUrl: z.url().default('http://localhost:3000'),
  })
  .parse({
    apiMode: process.env.NEXT_PUBLIC_API_MODE || undefined,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  });

export const SITE_URL = publicEnv.siteUrl;
// Compared as written, not from the parsed value: the build replaces it and drops what only the demo uses.
export const IS_DEMO = process.env.NEXT_PUBLIC_API_MODE !== 'http';
