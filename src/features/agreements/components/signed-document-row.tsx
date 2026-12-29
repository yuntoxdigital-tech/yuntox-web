'use client';

import { Download, Eye, Share2 } from 'lucide-react';
import { useState } from 'react';
import { saveBlob } from '@/shared/lib/save-blob';
import { shareDocument } from './share-document';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { notifyError } from '@/shared/ui/notify-error';
import type { AgreementDocument } from '../data/agreement-pdf';
import { readSignedDocument } from '../data/signed-document-repository';
import type { Agreement } from '../domain/types';
import { useObjectUrl } from './use-object-url';

type Task = 'view' | 'download' | 'share';

export function SignedDocumentRow({
  agreement,
  document,
  canDownload,
}: {
  agreement: Agreement;
  document: AgreementDocument;
  canDownload: boolean;
}) {
  const [busy, setBusy] = useState<Task | null>(null);
  const [shown, setShown] = useState<Blob>();
  const url = useObjectUrl(shown);
  const filename = `YUNTOX-${agreement.folio}-${document.title.replaceAll(' ', '-')}.pdf`;

  const run = async (task: Task) => {
    setBusy(task);
    try {
      const blob = await readSignedDocument(agreement, document);
      if (task === 'view') setShown(blob);
      else if (task === 'download') saveBlob(blob, filename);
      else await shareDocument(new File([blob], filename, { type: 'application/pdf' }));
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(null);
    }
  };
  const button = (task: Task, text: string, icon: typeof Eye) => (
    <Button
      variant="secondary"
      icon={icon}
      isLoading={busy === task}
      disabled={busy !== null}
      aria-label={`${text} ${document.title}`}
      onClick={() => void run(task)}
    >
      {text}
    </Button>
  );

  return (
    <li className="space-y-3 py-3">
      <p className="font-semibold">{document.title}</p>
      <div className="flex flex-wrap gap-2">
        {button('view', 'Ver', Eye)}
        {canDownload ? button('download', 'Descargar', Download) : null}
        {button('share', 'Compartir', Share2)}
      </div>
      {shown ? (
        <Dialog isOpen title={document.title} onClose={() => setShown(undefined)}>
          {url ? (
            <iframe
              src={url}
              title={document.title}
              className="h-[50dvh] w-full rounded-control border border-line"
            />
          ) : null}
        </Dialog>
      ) : null}
    </li>
  );
}
