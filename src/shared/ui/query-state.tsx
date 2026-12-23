import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describeError } from '@/shared/http/app-error';
import { Button } from './button';
import { Notice } from './notice';
import { Spinner } from './spinner';

interface QueryStateProps<Data> {
  query: UseQueryResult<Data>;
  children: (data: Data) => ReactNode;
}

/** Loading, error with retry, and content: the same three states on every screen. */
export function QueryState<Data>({ query, children }: QueryStateProps<Data>) {
  if (query.isPending) return <Spinner />;
  if (query.isError) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-10 text-center">
        <Notice tone="error">{describeError(query.error)}</Notice>
        <Button variant="secondary" isLoading={query.isFetching} onClick={() => void query.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  }
  return children(query.data);
}
