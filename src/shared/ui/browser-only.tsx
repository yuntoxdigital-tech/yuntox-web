'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { PageLoader } from './page-loader';

const subscribe = () => () => undefined;

/**
 * Waits for hydration before rendering screens that depend on browser data. Without it, a query answered
 * early by another part of the page would not match the HTML sent by the server.
 */
export function BrowserOnly({ children }: { children: ReactNode }) {
  const isHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return isHydrated ? children : <PageLoader />;
}
