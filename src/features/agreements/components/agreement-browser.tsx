'use client';

import { Search, TriangleAlert } from 'lucide-react';
import { Fragment } from 'react';
import { businessDate, formatMonth } from '@/shared/lib/dates';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { TextField } from '@/shared/ui/text-field';
import { ROLE_LABELS, STATUS_LABELS } from '../domain/labels';
import { listedStatus } from '../domain/rules';
import { AGREEMENT_STATUSES, type Agreement } from '../domain/types';
import { AgreementListItem } from './agreement-list-item';
import { useAgreementFilters, type StatusFilter } from './use-agreement-filters';
import { EmptyAgreements } from './empty-agreements';

const filterLabel = (filter: StatusFilter): string => (filter === 'all' ? 'Todos' : STATUS_LABELS[filter]);

const countOf = (count: number): string => (count === 1 ? '1 acuerdo' : `${count} acuerdos`);

const groupByMonth = (agreements: Agreement[]): [string, Agreement[]][] => [
  ...Map.groupBy(agreements, ({ createdAt }) => formatMonth(businessDate(new Date(createdAt)))),
];

export function AgreementBrowser({ agreements }: { agreements: Agreement[] }) {
  const { role, status, search, visible, hasFilters, setFilter, clearFilters, countByStatus } =
    useAgreementFilters(agreements);
  const filters = Object.fromEntries(
    (['all', ...AGREEMENT_STATUSES] as const)
      .filter((filter) => filter === 'all' || filter === status || countByStatus(filter) > 0)
      .filter((filter) => filter === 'all' || listedStatus(filter) === filter)
      .map((filter) => [
        filter,
        <Fragment key={filter}>
          {filter === 'late' ? <TriangleAlert aria-hidden className="size-4 shrink-0" /> : null}
          {`${filterLabel(filter)} (${countByStatus(filter)})`}
        </Fragment>,
      ]),
  );

  return (
    <div className="space-y-4">
      <TextField
        // The words of the ficha, as a label: a placeholder is cut with large text.
        label="Buscar por nombre o folio"
        icon={Search}
        type="search"
        placeholder="Nombre o folio"
        value={search}
        onChange={(event) => setFilter('q', event.target.value)}
      />
      <ChoiceGroup
        legend="Mi participación"
        isLegendHidden
        variant="segmented"
        name="role"
        options={ROLE_LABELS}
        selected={role}
        onChange={(event) => setFilter('role', event.target.value)}
      />
      <ChoiceGroup
        legend="Estado"
        isLegendHidden
        variant="filter"
        isScrollable
        name="status"
        options={filters}
        selected={status}
        onChange={(event) => setFilter('status', event.target.value)}
      />
      {visible.length === 0 ? (
        <EmptyAgreements role={role} hasFilters={hasFilters} onClearFilters={clearFilters} />
      ) : (
        groupByMonth(visible).map(([month, items]) => (
          <section key={month}>
            <h2 className="mb-2 flex flex-wrap justify-between gap-x-3 text-xs font-semibold tracking-wide text-muted uppercase">
              <span>{month}</span>
              <span className="sr-only">·</span>
              <span>{countOf(items.length)}</span>
            </h2>
            <ul className="space-y-3 *:overflow-hidden *:rounded-card *:border *:border-line *:bg-white *:shadow-card">
              {items.map((agreement) => (
                <AgreementListItem key={agreement.folio} agreement={agreement} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
