'use client';

import { Plus } from 'lucide-react';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useAgreements } from '../data/agreement-queries';
import { AgreementBrowser } from './agreement-browser';
import { OutdatedAgreementsNotice } from './outdated-agreements-notice';

export function AgreementList() {
  const query = useAgreements();
  return (
    <>
      <PageHeader
        title="Mis acuerdos"
        action={
          <ButtonLink href={ROUTES.newAgreement()} icon={Plus}>
            Nuevo acuerdo
          </ButtonLink>
        }
      />
      <QueryState query={query}>
        {(agreements) => (
          <div className="space-y-6">
            <OutdatedAgreementsNotice />
            <AgreementBrowser agreements={agreements} />
          </div>
        )}
      </QueryState>
    </>
  );
}
