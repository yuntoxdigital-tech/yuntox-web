'use client';

import { businessDate, formatMonth } from '@/shared/lib/dates';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { TextField } from '@/shared/ui/text-field';
import { ROLE_LABELS, STATUS_COPY } from '../domain/labels';
import { AGREEMENT_STATUSES, type Agreement } from '../domain/types';
import { AgreementListItem } from './agreement-list-item';
import { useAgreementFilters, type StatusFilter } from './use-agreement-filters';
import { EmptyAgreements } from './empty-agreements';

const filterLabel = (filter: StatusFilter): string =>
  filter === 'all' ? 'Todos' : STATUS_COPY[filter].label;

const groupByMonth = (agreements: Agreement[]): [string, Agreement[]][] => [
  ...Map.groupBy(agreements, ({ createdAt }) => formatMonth(businessDate(new Date(createdAt)))),
];

export function AgreementBrowser({ agreements }: { agreements: Agreement[] }) {
  const { role, status, search, visible, hasFilters, setFilter, clearFilters, countByStatus } =
    useAgreementFilters(agreements);
  const filters = Object.fromEntries(
    (['all', ...AGREEMENT_STATUSES] as const)
      .filter((filter) => filter === 'all' || filter === status || countByStatus(filter) > 0)
      .map((filter) => [filter, `${filterLabel(filter)} (${countByStatus(filter)})`]),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-5">
        <div className="min-w-0 grow basis-64">
          <TextField
            label="Buscar"
            type="search"
            placeholder="Nombre, persona o folio"
            value={search}
            onChange={(event) => setFilter('q', event.target.value)}
          />
        </div>
        <ChoiceGroup
          legend="Mi participación"
          name="role"
          options={ROLE_LABELS}
          selected={role}
          onChange={(event) => setFilter('role', event.target.value)}
        />
      </div>
      <ChoiceGroup
        legend="Estado"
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
            <h2 className="mb-3 font-extrabold first-letter:uppercase">{month}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white shadow-card">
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
