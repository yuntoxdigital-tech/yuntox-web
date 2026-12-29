'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiOperation } from '@/shared/http/api-operation';
import { GENERAL_DOCUMENTS, pendingConsents, type LegalDocumentId } from '@/shared/domain/consent';
import { consentRepository } from './consent-repository';

const CONSENTS_KEY = ['consents'] as const;

export const useConsents = () =>
  useQuery({
    queryKey: CONSENTS_KEY,
    queryFn: ({ signal }) => consentRepository.load(signal),
    // A consent withdrawn in another tab is read again as soon as this one is looked at.
    staleTime: 0,
  });

/** False until it is known that the general documents were accepted. */
export const useHasAcceptedDocuments = (): boolean => {
  const { data } = useConsents();
  return data !== undefined && pendingConsents(data, GENERAL_DOCUMENTS).length === 0;
};

export function useRevokeConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: apiOperation('Retirando tu autorización…'),
    mutationFn: (document: LegalDocumentId) => consentRepository.revoke(document),
    onSuccess: (records) => queryClient.setQueryData(CONSENTS_KEY, records),
  });
}

export function useAcceptConsents() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: apiOperation('Guardando tu aceptación…'),
    mutationFn: (documents: readonly LegalDocumentId[]) => consentRepository.accept(documents),
    onSuccess: (records) => queryClient.setQueryData(CONSENTS_KEY, records),
  });
}
