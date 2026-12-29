'use client';

import { Card } from '@/shared/ui/card';
import { QueryState } from '@/shared/ui/query-state';
import { useSigningStatus } from '../data/signing-status-queries';
import { useUnsignedDocuments } from '../data/unsigned-document-repository';
import { canSign, ownPartyOf, signableDocuments } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { signaturesTitle } from './signatures-card';
import { SigningDocuments } from './signing-documents';
import { UnsignedDocumentsPanel } from './unsigned-documents-panel';
import { useSignedNotice } from './use-signed-notice';
import { useSigningReading } from './use-signing-reading';

/** Read only: the signing happens with the provider, which tells the API. */
export function SigningStatusCard({ agreement }: { agreement: Agreement }) {
  const own = ownPartyOf(agreement);
  const query = useSigningStatus(agreement);
  const unsigned = useUnsignedDocuments(agreement, signableDocuments(agreement));
  const reading = useSigningReading(
    agreement,
    unsigned.data?.filter(({ isRead }) => isRead).map(({ id }) => id) ?? [],
  );
  const mine = query.data?.documents.flatMap(({ signers }) => signers.filter(({ party }) => party === own));
  useSignedNotice(agreement, mine?.length ? mine.every(({ state }) => state === 'signed') : undefined);
  return (
    <>
      {canSign(agreement, own) ? (
        <QueryState query={unsigned}>
          {(documents) => (
            <UnsignedDocumentsPanel agreement={agreement} reading={reading} documents={documents} />
          )}
        </QueryState>
      ) : null}
      <Card title={signaturesTitle(agreement)}>
        <QueryState query={query}>
          {(status) => (
            <SigningDocuments agreement={agreement} status={status} canSignNow={reading.isReady} />
          )}
        </QueryState>
      </Card>
    </>
  );
}
