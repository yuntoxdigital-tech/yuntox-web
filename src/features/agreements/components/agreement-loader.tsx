'use client';

import type { ReactNode } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { AppError } from '@/shared/http/app-error';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { QueryState } from '@/shared/ui/query-state';
import { useAgreement } from '../data/agreement-queries';
import type { Agreement } from '../domain/types';
import { OutdatedAgreementsNotice } from './outdated-agreements-notice';

interface AgreementLoaderProps {
  folio: string;
  children: (agreement: Agreement) => ReactNode;
}

export function AgreementLoader({ folio, children }: AgreementLoaderProps) {
  const query = useAgreement(folio);
  if (query.error instanceof AppError && query.error.kind === 'notFound') {
    return (
      <>
        <OutdatedAgreementsNotice />
        <EmptyState
          isPage
          title="No encontramos este acuerdo"
          description="Revisa el folio o vuelve a tus acuerdos."
          action={<ButtonLink href={ROUTES.agreements}>Ir a mis acuerdos</ButtonLink>}
        />
      </>
    );
  }
  return <QueryState query={query}>{children}</QueryState>;
}
