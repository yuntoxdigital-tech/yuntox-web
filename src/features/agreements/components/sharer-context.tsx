'use client';

import { createContext, use, type ReactNode } from 'react';

/**
 * What is asked of who shares a link or accepts a proposal: an email and to be an adult. It is composed
 * outside, from the profile.
 */
export interface Sharer {
  isReady: boolean;
  /** Full name in the profile, when it has one. */
  name: string;
  /** Shown until it is ready. */
  form: ReactNode;
}

export const SharerContext = createContext<Sharer | null>(null);

export function useSharer(): Sharer {
  const sharer = use(SharerContext);
  if (!sharer) throw new Error('useSharer needs a SharerContext.');
  return sharer;
}
