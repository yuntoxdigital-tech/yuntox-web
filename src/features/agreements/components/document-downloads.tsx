'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/ui/button';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { downloadAgreementPdf, type AgreementDocument } from '../data/agreement-pdf';
import { signableDocuments } from '../domain/rules';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

function availableDocuments(agreement: Agreement): AgreementDocument[] {
  const documents = signableDocuments(agreement).map((id) => ({ id, title: SAFEGUARDS[id].label }));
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
      toast.success('PDF descargado.');
    } catch {
      toast.error('No se pudo preparar el PDF. Inténtalo de nuevo.');
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <LoadingOverlay isOpen={exportingId !== null} message="Preparando tu PDF…" />
      {documents.map((document) => (
        <Button
          key={document.id}
          variant="secondary"
          icon={Download}
          fullWidth
          isLoading={exportingId === document.id}
          onClick={() => void exportDocument(document)}
        >
          {document.title} (demo)
        </Button>
      ))}
    </div>
  );
}
