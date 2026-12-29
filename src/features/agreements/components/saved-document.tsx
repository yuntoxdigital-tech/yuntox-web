'use client';

import { Eye } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
import type { DocumentFile } from '../domain/documents';
import { DocumentThumbnail } from './document-thumbnail';
import { DocumentViewer } from './document-viewer';

const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

interface SavedDocumentProps {
  folio: string;
  label: string;
  file: DocumentFile;
  /** For who may send another one in its place. */
  replace?: ReactNode;
}

export function SavedDocument({ folio, label, file, replace }: SavedDocumentProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control bg-field p-3">
      <DocumentThumbnail folio={folio} id={file.id} type={file.type} />
      <div className="min-w-0 flex-1 basis-32 text-sm wrap-anywhere">
        <p className="font-semibold">{file.name}</p>
        <p className="text-muted">Cargado con éxito · {sizeText(file.size)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" icon={Eye} aria-label={`Ver ${label}`} onClick={() => setIsOpen(true)}>
          Ver
        </Button>
        {replace}
      </div>
      {isOpen ? (
        <DocumentViewer folio={folio} id={file.id} title={label} onClose={() => setIsOpen(false)} />
      ) : null}
    </div>
  );
}
