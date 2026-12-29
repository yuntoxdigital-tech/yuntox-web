'use client';

import { useQuery } from '@tanstack/react-query';
import { AppError } from '@/shared/http/app-error';
import { SIGNATURE_BYTES, sniffType } from '../domain/documents';
import { documentRepository } from './document-repository';

/**
 * The content of a file, typed by what it really is. Anything that is not an image or a PDF is refused, so
 * nothing is ever opened as a page.
 */
export const useDocumentContent = (folio: string, id: string, isEnabled = true) =>
  useQuery({
    enabled: isEnabled,
    queryKey: ['document', folio, id],
    queryFn: async ({ signal }) => {
      const blob = await documentRepository.open(folio, id, signal);
      const type = sniffType(new Uint8Array(await blob.slice(0, SIGNATURE_BYTES).arrayBuffer()));
      if (!type) throw new AppError('unexpected', 'unsafe-file');
      return new Blob([blob], { type });
    },
    // Temporary: not kept once nothing shows it, and not downloaded again while something does.
    gcTime: 0,
    staleTime: Infinity,
  });
