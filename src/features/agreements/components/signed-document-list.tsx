'use client';

import { useQuery } from '@tanstack/react-query';
import { QueryState } from '@/shared/ui/query-state';
import { listSignedDocuments } from '../data/signed-document-repository';
import type { Agreement } from '../domain/types';
import { SignedDocumentRow } from './signed-document-row';

export function SignedDocumentList({
  agreement,
  canDownload = true,
}: {
  agreement: Agreement;
  canDownload?: boolean;
}) {
  const query = useQuery({
    queryKey: ['signed-documents', agreement.folio, agreement.version],
    queryFn: () => listSignedDocuments(agreement),
  });
  return (
    <QueryState query={query}>
      {(documents) => (
        <ul className="divide-y divide-line">
          {documents.map((document) => (
            <SignedDocumentRow
              key={document.id}
              agreement={agreement}
              document={document}
              canDownload={canDownload}
            />
          ))}
        </ul>
      )}
    </QueryState>
  );
}
