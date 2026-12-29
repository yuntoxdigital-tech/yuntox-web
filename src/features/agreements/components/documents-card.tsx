'use client';

import { Card } from '@/shared/ui/card';
import { isOperational } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { availableDocuments, DocumentDownloads } from './document-downloads';

/** Left out when there is nothing to download, as in a trust agreement that is still running. */
export function DocumentsCard({ agreement }: { agreement: Agreement }) {
  if (!isOperational(agreement) || availableDocuments(agreement).length === 0) return null;
  return (
    <Card title="Documentos" description="Vistas previas sin validez jurídica.">
      <DocumentDownloads agreement={agreement} />
    </Card>
  );
}
