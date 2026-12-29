'use client';

import { useEffect, useRef, useState } from 'react';

const OPENING_MS = 2000;

/**
 * A page cannot ask whether another app opened. Opening one, or a new tab, takes the focus away from
 * this page: when it keeps it, nothing opened.
 */
export function useAppNotOpened() {
  const [isNotOpened, setIsNotOpened] = useState(false);
  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);

  const watch = () => {
    stop.current();
    setIsNotOpened(false);
    const timer = setTimeout(() => {
      stop.current();
      setIsNotOpened(true);
    }, OPENING_MS);
    const left = () => stop.current();
    window.addEventListener('blur', left);
    window.addEventListener('pagehide', left);
    stop.current = () => {
      clearTimeout(timer);
      window.removeEventListener('blur', left);
      window.removeEventListener('pagehide', left);
    };
  };

  return { isNotOpened, watch };
}
