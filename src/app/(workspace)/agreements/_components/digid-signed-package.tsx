'use client';

import { SignedDocumentsCard } from '@/features/agreements/components/signed-documents-card';
import { ownPartyOf } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { SignedPackageButton } from '@/features/signing/components/signed-package-button';
import { useSigningSession } from '@/features/signing/data/signing-queries';

/** The signed document, with the package that DIGID signed when this browser prepared it. */
export function DigidSignedDocuments({ agreement }: { agreement: Agreement }) {
  const { folio } = agreement;
  const { data } = useSigningSession(folio, ownPartyOf(agreement));
  return (
    <SignedDocumentsCard
      agreement={agreement}
      {...(data?.status === 'completed'
        ? {
            download: (
              <div className="mt-3">
                <SignedPackageButton reference={data.reference} folio={folio} />
              </div>
            ),
          }
        : {})}
    />
  );
}
