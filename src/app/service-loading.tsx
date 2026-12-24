'use client';

import { useMutationState } from '@tanstack/react-query';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';

/** Covers the screen during every operation. Its mutation says what is happening in `meta`. */
export function ServiceLoading() {
  const operations = useMutationState({
    select: ({ state, options }) => ({
      isPending: state.status === 'pending',
      message: options.meta?.loadingMessage ?? 'Procesando…',
    }),
  });
  const pending = operations.find(({ isPending }) => isPending);
  // The last message stays while the overlay closes.
  const { message = '' } = pending ?? operations.at(-1) ?? {};
  return <LoadingOverlay isOpen={Boolean(pending)} message={message} />;
}
