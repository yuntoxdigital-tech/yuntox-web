import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/shared/http/api-client';
import { ownPartyOf } from '../domain/rules';
import { ownLinkOnly, signingStatusSchema } from '../domain/signing-status';
import type { Agreement } from '../domain/types';

const POLL_INTERVAL_MS = 5_000;

/** Assumed contract. The API has to send only the link of who asks; anything else is dropped here too. */
export const useSigningStatus = (agreement: Agreement) =>
  useQuery({
    queryKey: ['signing-status', agreement.folio, ownPartyOf(agreement)],
    queryFn: async ({ signal }) =>
      ownLinkOnly(
        await apiRequest(`/agreements/${encodeURIComponent(agreement.folio)}/signing`, {
          schema: signingStatusSchema,
          signal,
        }),
        ownPartyOf(agreement),
      ),
    refetchInterval: ({ state }) =>
      state.data?.state === 'pending' || state.data?.state === 'waitingData' ? POLL_INTERVAL_MS : false,
  });
