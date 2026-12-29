'use client';

import { useEffect, useState } from 'react';
import { z } from 'zod';
import { IS_DEMO } from '@/shared/config/env';
import { DEMO_ACCOUNT_COOKIE } from '@/shared/config/session';
import { serverRequest } from '@/shared/http/api-client';
import { readBrowserCookie } from '@/shared/lib/browser-cookie';
import { SESSION_LOST } from '@/shared/lib/session-lost';

const sessionSchema = z.object({ isSignedIn: z.boolean() });

/** The cookies of the real session cannot be read here, so the server is asked. */
const askIsSignedIn = async (): Promise<boolean> =>
  IS_DEMO
    ? readBrowserCookie(DEMO_ACCOUNT_COOKIE) !== ''
    : (await serverRequest('/session', { schema: sessionSchema })).isSignedIn;

/** Asked from the browser, so that public pages stay static. Without an answer it reads as a visitor. */
export function useIsSignedIn(): boolean {
  const [isSignedIn, setIsSignedIn] = useState(false);
  useEffect(() => {
    askIsSignedIn().then(setIsSignedIn, () => {});
    const lost = () => setIsSignedIn(false);
    window.addEventListener(SESSION_LOST, lost);
    return () => window.removeEventListener(SESSION_LOST, lost);
  }, []);
  return isSignedIn;
}
