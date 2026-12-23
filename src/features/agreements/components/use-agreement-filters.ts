'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { startTransition, useOptimistic } from 'react';
import { matchesSearch } from '../domain/rules';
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
  const status: StatusFilter = oneOf(AGREEMENT_STATUSES, searchParams.get('status')) ?? 'all';
  const search = searchParams.get('q') ?? '';

  const setFilter = (name: FilterName, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== 'all') next.set(name, value);
    else next.delete(name);
    if (name === 'role') next.delete('status');
    // The native call updates the address without asking the server for the page again.
    startTransition(() => {
      setQuery(next.toString());
      window.history.replaceState(null, '', next.size ? `${pathname}?${next}` : pathname);
    });
  };

  const inScope = agreements.filter(
    (agreement) => agreement.role === role && matchesSearch(agreement, search),
  );
  const countByStatus = (filter: StatusFilter) =>
    filter === 'all' ? inScope.length : inScope.filter((agreement) => agreement.status === filter).length;

  return {
    role,
    status,
    search,
    setFilter,
    countByStatus,
    visible: status === 'all' ? inScope : inScope.filter((agreement) => agreement.status === status),
  };
}
