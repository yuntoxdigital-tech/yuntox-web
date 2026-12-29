'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { startTransition, useOptimistic } from 'react';
import { businessDate } from '@/shared/lib/dates';
import { currentStatus, listedStatus } from '../domain/rules';
import { matchesSearch } from '../domain/search';
import {
  AGREEMENT_ROLES,
  AGREEMENT_STATUSES,
  type Agreement,
  type AgreementRole,
  type AgreementStatus,
} from '../domain/types';

export type StatusFilter = AgreementStatus | 'all';
type FilterName = 'role' | 'status' | 'q';

const oneOf = <Value extends string>(values: readonly Value[], text: string | null): Value | undefined =>
  values.find((value) => value === text);

/** Filters live in the address, so they survive reloads and can be shared or bookmarked. */
export function useAgreementFilters(agreements: readonly Agreement[]) {
  const pathname = usePathname();
  // The address updates in a transition; the optimistic copy keeps typing and radio buttons immediate.
  const [query, setQuery] = useOptimistic(useSearchParams().toString());
  const searchParams = new URLSearchParams(query);
  const role: AgreementRole = oneOf(AGREEMENT_ROLES, searchParams.get('role')) ?? 'lender';
  const requested = oneOf(AGREEMENT_STATUSES, searchParams.get('status'));
  // Addresses kept from before may name a status that now shares a filter.
  const status: StatusFilter = requested ? listedStatus(requested) : 'all';
  const search = searchParams.get('q') ?? '';

  const replaceQuery = (next: URLSearchParams) =>
    // The native call updates the address without asking the server for the page again.
    startTransition(() => {
      setQuery(next.toString());
      window.history.replaceState(null, '', next.size ? `${pathname}?${next}` : pathname);
    });

  const setFilter = (name: FilterName, value: string) => {
    const next = new URLSearchParams(searchParams);
    const isDefault = name === 'status' ? value === 'all' : value === '';
    if (isDefault) next.delete(name);
    else next.set(name, value);
    if (name === 'role') next.delete('status');
    replaceQuery(next);
  };
  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('status');
    replaceQuery(next);
  };

  const inScope = agreements.filter(
    (agreement) => agreement.role === role && matchesSearch(agreement, search),
  );
  const today = businessDate();
  const withStatus = (filter: StatusFilter) =>
    filter === 'all'
      ? inScope
      : inScope.filter((agreement) => listedStatus(currentStatus(agreement, today)) === filter);

  return {
    role,
    status,
    search,
    hasFilters: search !== '' || status !== 'all',
    setFilter,
    clearFilters,
    countByStatus: (filter: StatusFilter) => withStatus(filter).length,
    visible: withStatus(status),
  };
}
