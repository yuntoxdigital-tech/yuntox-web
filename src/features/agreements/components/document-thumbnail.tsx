'use client';

import { FileText } from 'lucide-react';
import { useDocumentContent } from '../data/document-queries';
import { useObjectUrl } from './use-object-url';

/** A small preview of an image; an icon for a PDF or while there is nothing to show. */
export function DocumentThumbnail({ folio, id, type }: { folio: string; id: string; type: string }) {
  // A PDF has no preview here, so it is not downloaded for an icon.
  const isImage = type.startsWith('image/');
  const { data } = useDocumentContent(folio, id, isImage);
  // The viewer shares the query, so opening a PDF leaves its content here too.
  const url = useObjectUrl(isImage ? data : undefined);
  return (
    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-control bg-white text-primary">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a private file of this browser
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <FileText aria-hidden className="size-6" />
      )}
    </span>
  );
}
