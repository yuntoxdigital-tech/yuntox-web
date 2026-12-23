'use client';

import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { businessDate, formatMonth } from '@/shared/lib/dates';
import { Button, ButtonLink } from '@/shared/ui/button';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { EmptyState } from '@/shared/ui/empty-state';
import { TextField } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useAgreements, useExampleAgreements } from '../data/agreement-queries';
import { ROLE_LABELS, STATUS_COPY } from '../domain/labels';
import { AGREEMENT_STATUSES, type Agreement, type AgreementRole } from '../domain/types';
import { AgreementListItem } from './agreement-list-item';
import { describeAgreementError } from './agreement-messages';
import { useAgreementFilters, type StatusFilter } from './use-agreement-filters';

const filterLabel = (filter: StatusFilter): string =>
  filter === 'all' ? 'Todos' : STATUS_COPY[filter].label;

const groupByMonth = (agreements: Agreement[]): [string, Agreement[]][] => [
  ...Map.groupBy(agreements, ({ createdAt }) => formatMonth(businessDate(new Date(createdAt)))),
];

function ExampleToggle({ hasExamples }: { hasExamples: boolean }) {
  const examples = useExampleAgreements();
  if (!IS_DEMO) return null;
  return (
    <Button
      variant="secondary"
      isLoading={examples.isPending}
      onClick={() =>
        examples.mutate(hasExamples ? 'remove' : 'add', {
          onError: (error) => toast.error(describeAgreementError(error)),
        })
      }
    >
      {hasExamples ? 'Quitar ejemplos' : 'Cargar ejemplos'}
    </Button>
  );
}

interface EmptyAgreementsProps {
  role: AgreementRole;
  hasFilters: boolean;
  onClearFilters: () => void;
}

function EmptyAgreements({ role, hasFilters, onClearFilters }: EmptyAgreementsProps) {
  if (hasFilters) {
    return (
      <EmptyState
        title="Ningún acuerdo coincide"
        description="Prueba con otra búsqueda o revisa todos los estados."
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            Limpiar filtros
          </Button>
        }
      />
    );
  }
  if (role === 'guarantor') {
    return (
      <EmptyState
        title="Aún no tienes acuerdos como aval"
        description="Aquí aparecerán los acuerdos en los que participes como aval."
      />
    );
  }
  return (
    <EmptyState
      title={`Aún no tienes acuerdos como ${ROLE_LABELS[role].toLowerCase()}`}
      description="Crea una propuesta y compártela cuando esté lista."
      action={
        <ButtonLink href={ROUTES.newAgreement({ role })} icon={Plus}>
          Crear acuerdo
        </ButtonLink>
      }
    />
  );
}

function AgreementBrowser({ agreements }: { agreements: Agreement[] }) {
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

export function AgreementList() {
  const query = useAgreements();
  return (
    <>
      <PageHeader
        title="Mis acuerdos"
        description="Revisa tus cuentas de forma clara y organizada."
        action={
          <div className="flex flex-wrap gap-3">
            <ExampleToggle hasExamples={query.data?.some(({ isExample }) => isExample) ?? false} />
            <ButtonLink href={ROUTES.newAgreement()} icon={Plus}>
              Crear acuerdo
            </ButtonLink>
          </div>
        }
      />
      <QueryState query={query}>{(agreements) => <AgreementBrowser agreements={agreements} />}</QueryState>
    </>
  );
}
