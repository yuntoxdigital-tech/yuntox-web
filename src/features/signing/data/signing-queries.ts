'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SigningParty, SigningRequest, SigningSession } from '@/shared/domain/signing';
import { AppError } from '@/shared/http/app-error';
import { referenceStore } from './reference-store';
import { signingClient } from './signing-client';

const POLL_INTERVAL_MS = 5_000;
const sessionKey = (folio: string) => ['signing', folio] as const;

/** Null when there is nothing to sign: never prepared, cancelled or no longer available. */
async function readSession(folio: string, signal: AbortSignal): Promise<SigningSession | null> {
  const reference = referenceStore.read(folio);
  if (!reference) return null;
  try {
    const session = await signingClient.read(reference, signal);
    if (session.status !== 'cancelled') return session;
  } catch (error) {
    if (!(error instanceof AppError && error.code === 'signing-not-found')) throw error;
  }
  referenceStore.remove(folio);
  return null;
}

/** Asks again while somebody has to sign, because DIGID cannot notify this browser. */
export const useSigningSession = (folio: string) =>
  useQuery({
    queryKey: sessionKey(folio),
    queryFn: ({ signal }) => readSession(folio, signal),
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data?.status === 'pending' ? POLL_INTERVAL_MS : false),
  });

export function usePrepareSigning(folio: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: SigningRequest) => {
      const session = await signingClient.prepare(request);
      referenceStore.save(folio, session.reference);
      return session;
    },
    onSuccess: (session) => queryClient.setQueryData(sessionKey(folio), session),
  });
}

export function useCancelSigning(folio: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reference: string) => {
      await signingClient.cancel(reference);
      referenceStore.remove(folio);
    },
    onSuccess: () => queryClient.setQueryData(sessionKey(folio), null),
    // Shows who signed meanwhile, when that is why it failed.
    onError: () => void queryClient.invalidateQueries({ queryKey: sessionKey(folio) }),
  });
}

export const useInviteSigner = (reference: string) =>
  useMutation({ mutationFn: (party: SigningParty) => signingClient.invite(reference, party) });

export const useSignedPackage = (reference: string) =>
  useMutation({ mutationFn: () => signingClient.download(reference) });
