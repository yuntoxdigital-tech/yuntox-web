'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { AppError } from '@/shared/http/app-error';

const RETRYABLE = new Set(['network', 'timeout', 'unavailable']);
const MAX_RETRIES = 2;

/** Reads are retried only when the connection failed. Writes are never retried on their own. */
const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        networkMode: 'always',
        retry: (failures, error) =>
          error instanceof AppError && RETRYABLE.has(error.kind) && failures < MAX_RETRIES,
      },
      mutations: { networkMode: 'always' },
    },
  });

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster position="top-center" richColors closeButton containerAriaLabel="Avisos" />
    </QueryClientProvider>
  );
}
