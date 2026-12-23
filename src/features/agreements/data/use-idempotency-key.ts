import { useRef } from 'react';

/** Retrying the same content reuses the key. Any change in the content is a new operation. */
export function useIdempotencyKey() {
  const last = useRef({ content: '', key: '' });
  return {
    keyFor: (payload: unknown): string => {
      const content = JSON.stringify(payload);
      if (content !== last.current.content) last.current = { content, key: crypto.randomUUID() };
      return last.current.key;
    },
    renew: () => {
      last.current = { content: '', key: '' };
    },
  };
}
