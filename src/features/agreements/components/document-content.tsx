'use client';

import { appearance } from '@/shared/ui/button-appearance';
import { Notice } from '@/shared/ui/notice';
import { PageLoader } from '@/shared/ui/page-loader';
import { useDocumentContent } from '../data/document-queries';
import { downloadName } from '../domain/documents';
import { useObjectUrl } from './use-object-url';

export interface DocumentContentProps {
  folio: string;
  id: string;
  title: string;
}

export function DocumentContent({ folio, id, title }: DocumentContentProps) {
  const { data, isError } = useDocumentContent(folio, id);
  const url = useObjectUrl(data);
  if (isError)
    return <Notice tone="error">No pudimos abrir este archivo. Ciérralo e inténtalo de nuevo.</Notice>;
  if (!data || !url) return <PageLoader />;
  return (
    <div className="space-y-3">
      {data.type === 'application/pdf' ? (
        <iframe src={url} title={title} className="h-[50dvh] w-full rounded-control border border-line" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- a private file of this browser
        <img src={url} alt={title} className="mx-auto max-h-[60dvh] max-w-full rounded-control" />
      )}
      {/* For browsers that do not show a PDF inside a page. */}
      <a
        href={url}
        download={downloadName(title, data.type)}
        className={appearance({ variant: 'secondary', fullWidth: true })}
      >
        Descargar
      </a>
    </div>
  );
}
