'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiOperation } from '@/shared/http/api-operation';
import type { ResponseCommand } from '../domain/lifecycle';
import type { ShareChannel } from '../domain/share-link';
import type { Agreement } from '../domain/types';
import { shareLinkRepository } from './share-link-repository';
import { storeAgreement } from './store-agreement';
import { useIdempotencyKey } from './use-idempotency-key';

/** A measure of the channel: if it cannot be saved, sharing goes on and nothing is asked of the person. */
export const recordShareChannel = (agreement: Agreement, channel: ShareChannel): void =>
  void shareLinkRepository.recordChannel(agreement, channel).catch(() => {});

export const useShareLink = (agreement: Agreement, enabled: boolean, sharerName?: string) =>
  useQuery({
    queryKey: ['share-link', agreement.folio, agreement.version],
    queryFn: () => shareLinkRepository.create(agreement, sharerName),
    enabled,
  });

/** Read again each time the page opens: a link stops working without this browser doing anything. */
export const useSharedLink = (token: string) =>
  useQuery({
    queryKey: ['shared-link', token],
    queryFn: ({ signal }) => shareLinkRepository.resolve(token, signal),
    staleTime: 0,
  });

export function useRespondToLink(token: string, { folio, version, updatedAt }: Agreement) {
  const queryClient = useQueryClient();
  const { keyFor } = useIdempotencyKey();
  const seen = { folio, version, updatedAt };
  return useMutation({
    meta: apiOperation('Enviando tu respuesta…'),
    mutationFn: (command: ResponseCommand) =>
      shareLinkRepository.respond(token, seen, command, keyFor({ seen, command })),
    onSuccess: (answered) => storeAgreement(queryClient, answered),
    // Shows what changed, or that it can no longer be answered.
    onError: () => void queryClient.invalidateQueries({ queryKey: ['shared-link', token] }),
  });
}
