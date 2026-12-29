'use client';

import { ProposalResult } from '@/features/agreements/components/proposal-result';
import type { Agreement } from '@/features/agreements/domain/types';
import { useNewProposal } from './use-new-proposal';

export function ResultWithActions({ agreement }: { agreement: Agreement }) {
  return <ProposalResult agreement={agreement} {...useNewProposal(agreement)} />;
}
