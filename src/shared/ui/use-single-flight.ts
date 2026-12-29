import { useRef } from 'react';

/** Ignores a repeat of what is still running, as the second click of a double click, before a button disables. */
export function useSingleFlight() {
  const running = useRef(new Set<string>());
  return async (content: unknown, task: () => Promise<void>): Promise<void> => {
    const key = JSON.stringify(content);
    if (running.current.has(key)) return;
    running.current.add(key);
    try {
      await task();
    } finally {
      running.current.delete(key);
    }
  };
}
