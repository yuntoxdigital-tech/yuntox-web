'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { loginPath } from '@/shared/config/routes';
import { AppError, describeError } from '@/shared/http/app-error';
import { Button } from './button';
import { ButtonLink } from './button-link';
import { Notice } from './notice';
import { PageLoader } from './page-loader';

interface QueryStateProps<Data> {
  query: UseQueryResult<Data>;
  messages?: Record<string, string>;
  children: (data: Data) => ReactNode;
}

/**
 * Loading, error with a way out, and content: the same three states on every screen. A failed refresh keeps
 * the content, because replacing it would discard what someone is typing.
 */
export function QueryState<Data>({ query, messages, children }: QueryStateProps<Data>) {
  const pathname = usePathname();
  // Also while trying again after an error.
  if (query.isPending || (query.isLoadingError && query.isFetching)) return <PageLoader />;
  if (!query.isLoadingError) return children(query.data);

  const isSignedOut = query.error instanceof AppError && query.error.kind === 'unauthorized';
  return (
    <div className="mx-auto max-w-lg space-y-4 py-10 text-center">
      <Notice tone="error">{describeError(query.error, messages)}</Notice>
      {isSignedOut ? (
        <ButtonLink href={loginPath(pathname)}>Iniciar sesión</ButtonLink>
      ) : (
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
