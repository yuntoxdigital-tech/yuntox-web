'use client';

import { useMutationState } from '@tanstack/react-query';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';

/** Covers the screen while a service answers. Operations without `loadingMessage` call no service. */
export function ServiceLoading() {
  const calls = useMutationState({
    filters: { predicate: ({ options }) => Boolean(options.meta?.loadingMessage) },
    select: ({ state, options }) => ({
      isPending: state.status === 'pending',
      message: options.meta?.loadingMessage ?? '',
    }),
  });
  const pending = calls.find(({ isPending }) => isPending);
  // The last message stays while the overlay closes.
  const { message = '' } = pending ?? calls.at(-1) ?? {};
  return <LoadingOverlay isOpen={Boolean(pending)} message={message} />;
}
