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
