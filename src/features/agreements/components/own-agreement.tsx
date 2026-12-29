'use client';

import { QueryState } from '@/shared/ui/query-state';
import { useAgreement } from '../data/agreement-queries';
import { AgreementSummary } from './agreement-summary';

/** What who opens its own link reads: its summary, with nothing to answer. */
export function OwnAgreement({ folio }: { folio: string }) {
  const query = useAgreement(folio);
  return (
    <QueryState query={query}>
      {(agreement) => <AgreementSummary agreement={agreement} hidesCost actions={null} />}
    </QueryState>
  );
}
