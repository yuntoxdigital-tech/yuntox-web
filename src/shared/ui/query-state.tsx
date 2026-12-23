'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import type { Route } from 'next';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { AppError, describeError } from '@/shared/http/app-error';
import { Button, ButtonLink } from './button';
import { Notice } from './notice';
import { Spinner } from './spinner';

interface QueryStateProps<Data> {
  query: UseQueryResult<Data>;
  children: (data: Data) => ReactNode;
}

/**
 * Loading, error with a way out, and content: the same three states on every screen. A failed refresh keeps
 * the content, because replacing it would discard what someone is typing.
 */
export function QueryState<Data>({ query, children }: QueryStateProps<Data>) {
  const pathname = usePathname();
  if (query.isPending) return <Spinner />;
  if (!query.isLoadingError) return children(query.data);

  const isSignedOut = query.error instanceof AppError && query.error.kind === 'unauthorized';
  return (
    <div className="mx-auto max-w-lg space-y-4 py-10 text-center">
      <Notice tone="error">{describeError(query.error)}</Notice>
      {isSignedOut ? (
        <ButtonLink href={`${ROUTES.login}?next=${encodeURIComponent(pathname)}` as Route}>
          Iniciar sesión
        </ButtonLink>
      ) : (
        <Button variant="secondary" isLoading={query.isFetching} onClick={() => void query.refetch()}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
