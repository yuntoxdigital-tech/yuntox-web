'use client';

import { Download, Share2 } from 'lucide-react';
import { saveBlob } from '@/shared/lib/save-blob';
import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';
import { notifyError } from '@/shared/ui/notify-error';
import type { UnsignedDocument } from '../data/unsigned-document-repository';
import { SAFEGUARDS } from '../domain/safeguards';
import { shareDocument } from './share-document';
import { useObjectUrl } from './use-object-url';

/** The real document without signatures, as the API delivers it. Never a sample in its place. */
export function UnsignedFile({ folio, document }: { folio: string; document: UnsignedDocument }) {
  const url = useObjectUrl(document.file);
  const { label } = SAFEGUARDS[document.id];
  const { file } = document;
  if (!file)
    return (
      <Notice tone="warning" title="El documento sin firmar todavía no está disponible.">
        La firma se activa cuando puedas leerlo.
      </Notice>
    );
  const filename = `YUNTOX-${folio}-${document.id}-sin-firmar.pdf`;
  const share = async () => {
    try {
      await shareDocument(new File([file], filename, { type: 'application/pdf' }));
    } catch (error) {
      notifyError(error);
    }
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {document.isRead ? 'Leído' : 'La firma se activa cuando quede registrado que lo leíste completo.'}
      </p>
      {url ? (
        <iframe src={url} title={label} className="h-[60dvh] w-full rounded-control border border-line" />
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          icon={Download}
          aria-label={`Descargar PDF: ${label}`}
          onClick={() => saveBlob(file, filename)}
        >
          Descargar PDF
        </Button>
        <Button
          variant="secondary"
          icon={Share2}
          aria-label={`Compartir: ${label}`}
          onClick={() => void share()}
        >
          Compartir
        </Button>
      </div>
    </div>
  );
}
