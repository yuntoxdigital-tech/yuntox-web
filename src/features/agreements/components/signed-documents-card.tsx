'use client';

import type { ReactNode } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { signableDocuments } from '../domain/rules';
import { hasSignedDocument } from '../domain/signing-reading';
import type { Agreement } from '../domain/types';
import { SignedDocumentList } from './signed-document-list';

/** Named after what was signed. */
function titleOf(agreement: Agreement): string {
  const documents = signableDocuments(agreement);
  if (documents.length > 1) return 'Contrato y pagaré firmados';
  return documents[0] === 'promissoryNote' ? 'Pagaré firmado' : 'Contrato firmado';
}

/** `download` is what the signing provider signed: with it, nothing else is offered to download. */
export function SignedDocumentsCard({ agreement, download }: { agreement: Agreement; download?: ReactNode }) {
  if (!hasSignedDocument(agreement)) return null;
  return (
    <Card
      title={titleOf(agreement)}
      action={<Badge tone="success">Firmado</Badge>}
      {...(IS_DEMO ? { description: 'Copia de demostración, sin validez jurídica.' } : {})}
    >
      <SignedDocumentList agreement={agreement} canDownload={!download} />
      {download}
    </Card>
  );
}
