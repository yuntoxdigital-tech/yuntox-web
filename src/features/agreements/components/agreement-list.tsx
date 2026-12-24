'use client';

import { Plus } from 'lucide-react';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useAgreements } from '../data/agreement-queries';
import { AgreementBrowser } from './agreement-browser';

export function AgreementList() {
  const query = useAgreements();
  return (
    <>
      <PageHeader
        title="Mis acuerdos"
        description="Revisa tus cuentas de forma clara y organizada."
        action={
          <ButtonLink href={ROUTES.newAgreement()} icon={Plus}>
            Crear acuerdo
          </ButtonLink>
        }
      />
      <QueryState query={query}>{(agreements) => <AgreementBrowser agreements={agreements} />}</QueryState>
    </>
  );
}
