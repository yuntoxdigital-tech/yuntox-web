'use client';

import { useAgreements } from '@/features/agreements/data/agreement-queries';
import { AgreementListItem } from '@/features/agreements/components/agreement-list-item';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { QueryState } from '@/shared/ui/query-state';

const RECENT_COUNT = 3;

export const RecentAgreements = () => (
  <QueryState query={useAgreements()}>
    {(agreements) =>
      agreements.length === 0 ? null : (
        <Card
          title="Acuerdos recientes"
          action={
            <ButtonLink href={ROUTES.agreements} variant="ghost">
              Ver todos
            </ButtonLink>
          }
        >
          <ul className="-mx-[min(1.25rem,6vw)] -mb-[min(1.25rem,6vw)] divide-y divide-line sm:-mx-6 sm:-mb-6">
            {agreements.slice(0, RECENT_COUNT).map((agreement) => (
              <AgreementListItem key={agreement.folio} agreement={agreement} />
            ))}
          </ul>
        </Card>
      )
    }
  </QueryState>
);
