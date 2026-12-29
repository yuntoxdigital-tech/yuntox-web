'use client';

import { useSyncExternalStore } from 'react';
import { businessDate, type IsoDate } from '@/shared/lib/dates';

/** ponytail: looks twice a minute; a timer set for midnight if that ever matters. */
const EVERY_MS = 30_000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, EVERY_MS);
  // Timers of a tab in the background are slowed down.
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** Today in Mexico City, rendering the screen again when the day changes while it is open. */
export const useToday = (): IsoDate =>
  useSyncExternalStore(
    subscribe,
    () => businessDate(),
    () => businessDate(),
  );
