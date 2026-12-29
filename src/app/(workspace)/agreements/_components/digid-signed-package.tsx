'use client';

import { SignedDocumentsCard } from '@/features/agreements/components/signed-documents-card';
import { useAgreementAction } from '@/features/agreements/components/use-agreement-action';
import { currentStatus, ownPartyOf } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { SignedPackageButton } from '@/features/signing/components/signed-package-button';
import { useCloseSigning, useSigningSession } from '@/features/signing/data/signing-queries';
import { useSignatureSync } from './use-signature-sync';
import { businessDate } from '@/shared/lib/dates';

/** The signed documents, with the packages that DIGID signed when this browser prepared them. */
export function DigidSignedDocuments({ agreement }: { agreement: Agreement }) {
  const { folio } = agreement;
  const query = useSigningSession(folio, ownPartyOf(agreement));
  const { data } = query;
  // Also from here: the time to sign may have run out, or DIGID may have signatures that are not recorded.
  useSignatureSync(agreement, useAgreementAction(agreement), query);
  useCloseSigning(folio, currentStatus(agreement, businessDate()) === 'cancelled');
  return (
    <SignedDocumentsCard
      agreement={agreement}
      {...(data?.status === 'completed'
        ? {
            download: (
              <div className="mt-3 flex flex-col gap-2 sm:items-start">
                {data.documents.map(({ type }) => (
                  <SignedPackageButton key={type} reference={data.reference} folio={folio} type={type} />
                ))}
              </div>
            ),
          }
        : {})}
    />
  );
}
