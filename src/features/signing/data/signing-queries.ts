'use client';

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { SigningParty, SigningRequest } from '@/shared/domain/signing';
import { AppError } from '@/shared/http/app-error';
import { prepareOnce, readSession } from './prepare-document';
import { referenceStore } from './reference-store';
import { signingClient } from './signing-client';

const POLL_INTERVAL_MS = 5_000;
const sessionKey = (folio: string) => ['signing', folio] as const;

/** The document exists no more, so asking again is useless. */
export const hasEnded = (error: unknown): boolean =>
  error instanceof AppError && (error.code === 'signing-not-found' || error.code === 'signing-cancelled');

/** Asks again while somebody has to sign, because DIGID cannot notify this browser. */
export const useSigningSession = (folio: string, party: SigningParty) =>
  useQuery({
    queryKey: [...sessionKey(folio), party],
    queryFn: ({ signal }) => readSession(folio, party, signal),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.status === 'pending' && !hasEnded(state.error) ? POLL_INTERVAL_MS : false,
  });

export function usePrepareSigning(folio: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: {
      loadingMessage: 'Creando el documento en DIGID…',
      successMessage: 'DIGID creó el documento. Ya se puede firmar.',
    },
    mutationFn: (request: SigningRequest) =>
      navigator.locks.request(`yuntox-signing-${folio}`, () => prepareOnce(folio, request)),
    // Who prepares is the first signer.
    onSuccess: (session) => queryClient.setQueryData([...sessionKey(folio), 'creator'], session),
  });
}

/** Drops the read in progress too: it would report as a surprise what the person has just done. */
async function clearSession(queryClient: QueryClient, folio: string): Promise<void> {
  await queryClient.cancelQueries({ queryKey: sessionKey(folio) });
  queryClient.setQueriesData({ queryKey: sessionKey(folio) }, null);
}

/** Lets the person start again after a document ended. */
export function useForgetSigning(folio: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => referenceStore.remove(folio),
    onSuccess: () => clearSession(queryClient, folio),
  });
}

export function useCancelSigning(folio: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: {
      loadingMessage: 'Cancelando el documento en DIGID…',
      successMessage: 'DIGID confirmó la cancelación del documento.',
    },
    mutationFn: async (reference: string) => {
      await signingClient.cancel(reference);
      referenceStore.remove(folio);
    },
    onSuccess: () => clearSession(queryClient, folio),
    // Shows who signed meanwhile, when that is why it failed.
    onError: () => void queryClient.invalidateQueries({ queryKey: sessionKey(folio) }),
  });
}

export const useInviteSigner = (reference: string) =>
  useMutation({
    meta: { loadingMessage: 'Solicitando a DIGID el envío del correo…' },
    mutationFn: (party: SigningParty) => signingClient.invite(reference, party),
  });

export const useSignedPackage = (reference: string) =>
  useMutation({
    meta: {
      loadingMessage: 'Descargando de DIGID el documento firmado…',
      successMessage: 'DIGID entregó el documento firmado.',
    },
    mutationFn: () => signingClient.download(reference),
  });
