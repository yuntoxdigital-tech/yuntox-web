'use client';

import { Formalization } from '@/features/agreements/components/formalization';
import { currentStatus } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { useCloseSigning } from '@/features/signing/data/signing-queries';
import { DigidSignatures } from './digid-signatures';
import { businessDate } from '@/shared/lib/dates';

/** The agreement may run out of time while this screen is open. */
export function DigidFormalization({ agreement }: { agreement: Agreement }) {
  useCloseSigning(agreement.folio, currentStatus(agreement, businessDate()) === 'cancelled');
  return <Formalization agreement={agreement} SignatureStep={DigidSignatures} />;
}
