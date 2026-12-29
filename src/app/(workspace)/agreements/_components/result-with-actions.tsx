'use client';

import { ProposalResult } from '@/features/agreements/components/proposal-result';
import { currentStatus } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { useCloseSigning } from '@/features/signing/data/signing-queries';
import { useNewProposal } from './use-new-proposal';
import { businessDate } from '@/shared/lib/dates';

export function ResultWithActions({ agreement }: { agreement: Agreement }) {
  useCloseSigning(agreement.folio, currentStatus(agreement, businessDate()) === 'cancelled');
  return <ProposalResult agreement={agreement} {...useNewProposal(agreement)} />;
}
