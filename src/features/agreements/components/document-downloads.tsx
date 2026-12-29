'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import { notify } from '@/shared/ui/notify';
import { Button } from '@/shared/ui/button';
import { downloadAgreementPdf, type AgreementDocument } from '../data/agreement-pdf';
import { signableDocuments } from '../domain/rules';
import { hasSignedDocument } from '../domain/signing-reading';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

export function availableDocuments(agreement: Agreement): AgreementDocument[] {
  // A signed document has its own card: a draft next to it would be taken for it.
  const drafts = hasSignedDocument(agreement) ? [] : signableDocuments(agreement);
  const documents = drafts.map((id) => ({ id, title: SAFEGUARDS[id].label }));
  return agreement.status === 'settled'
    ? [...documents, { id: 'settlement', title: 'Constancia de liquidación' }]
    : documents;
}

export function DocumentDownloads({ agreement }: { agreement: Agreement }) {
  const [exportingId, setExportingId] = useState<string | null>(null);
  const documents = availableDocuments(agreement);
  if (documents.length === 0) return <p className="text-sm text-muted">Este acuerdo no genera documentos.</p>;

  const exportDocument = async (document: AgreementDocument) => {
    setExportingId(document.id);
    try {
      await downloadAgreementPdf(agreement, document);
    } catch {
      notify('error', 'No se pudo preparar el PDF. Inténtalo de nuevo.');
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {documents.map((document) => (
        <Button
          key={document.id}
          variant="secondary"
          icon={Download}
          fullWidth
          isLoading={exportingId === document.id}
          onClick={() => void exportDocument(document)}
        >
          {document.title}
        </Button>
      ))}
    </div>
  );
}
