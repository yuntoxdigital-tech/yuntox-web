import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import type { SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { readStored } from './http-document-repository';

const POLL_INTERVAL_MS = 5_000;
const unsignedSchema = z.object({
  url: z.url(),
  /** When the provider or the API registered that who asks read it whole. */
  readAt: z.iso.datetime({ offset: true }).nullish(),
});

interface Loaded {
  id: SafeguardId;
  isRead: boolean;
  file?: Blob;
}

/** Assumed contract: the real document without signatures, or none while the API does not give it. */
export function useUnsignedDocuments(agreement: Agreement, ids: readonly SafeguardId[]) {
  const client = useQueryClient();
  // Another document prepared for the same version is another file.
  const queryKey = [
    'unsigned-documents',
    agreement.folio,
    agreement.version,
    agreement.progress.document,
    ids,
  ];
  return useQuery({
    queryKey,
    queryFn: ({ signal }): Promise<Loaded[]> => {
      // The file does not change: what is asked again and again is only whether it was read.
      const held = client.getQueryData<Loaded[]>(queryKey);
      return Promise.all(
        ids.map(async (id) => {
          const path = `/agreements/${encodeURIComponent(agreement.folio)}/signing/documents/${id}`;
          try {
            const { url, readAt } = await apiRequest(path, { schema: unsignedSchema, signal });
            const file = held?.find((document) => document.id === id)?.file;
            return { id, isRead: Boolean(readAt), file: file ?? (await readStored(url, signal)) };
          } catch (error) {
            if (error instanceof AppError && error.kind === 'notFound') return { id, isRead: false };
            throw error;
          }
        }),
      );
    },
    // Until the reading of every one is registered, which happens away from this screen.
    refetchInterval: ({ state }) => (state.data?.every(({ isRead }) => isRead) ? false : POLL_INTERVAL_MS),
  });
}

export type UnsignedDocument = NonNullable<ReturnType<typeof useUnsignedDocuments>['data']>[number];
