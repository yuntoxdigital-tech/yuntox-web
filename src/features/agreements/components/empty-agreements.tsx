'use client';

import { Plus } from 'lucide-react';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { ROLE_LABELS } from '../domain/labels';
import { type AgreementRole } from '../domain/types';

interface EmptyAgreementsProps {
  role: AgreementRole;
  hasFilters: boolean;
  onClearFilters: () => void;
}

export function EmptyAgreements({ role, hasFilters, onClearFilters }: EmptyAgreementsProps) {
  // An empty list always offers a new agreement, whatever left it empty.
  const create = (
    <ButtonLink href={ROUTES.newAgreement(role === 'guarantor' ? {} : { role })} icon={Plus}>
      Nuevo acuerdo
    </ButtonLink>
  );
  if (hasFilters) {
    return (
      <EmptyState
        title="Ningún acuerdo coincide"
        description="Prueba con otra búsqueda o revisa todos los estados."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={onClearFilters}>
              Limpiar filtros
            </Button>
            {create}
          </div>
        }
      />
    );
  }
  if (role === 'guarantor') {
    return (
      <EmptyState
        title="Aún no tienes acuerdos como aval"
        description="Aquí aparecerán los acuerdos en los que participes como aval."
        action={create}
      />
    );
  }
  return (
    <EmptyState
      title={`Aún no tienes acuerdos como ${ROLE_LABELS[role].toLowerCase()}`}
      description={`Crea una ${role === 'borrower' ? 'solicitud' : 'propuesta'} y compártela cuando esté lista.`}
      action={create}
    />
  );
}
