'use client';

import { AgreementDetail } from '@/features/agreements/components/agreement-detail';
import type { Agreement } from '@/features/agreements/domain/types';
import { IS_DEMO } from '@/shared/config/env';
import { DigidSignedDocuments } from './digid-signed-package';
import { useNewProposal } from './use-new-proposal';

export function DetailWithReuse({ agreement }: { agreement: Agreement }) {
  return (
    <AgreementDetail
      agreement={agreement}
      {...useNewProposal(agreement)}
      {...(IS_DEMO ? { signedDocuments: <DigidSignedDocuments agreement={agreement} /> } : {})}
    />
  );
}
