'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AgreementCommand } from '../domain/lifecycle';
import type { Agreement, AgreementSnapshot, NewAgreement } from '../domain/types';
import { agreementRepository } from './agreement-repository';
import { useIdempotencyKey } from './use-idempotency-key';

export const AGREEMENTS_KEY = ['agreements'] as const;
const detailKey = (folio: string) => [...AGREEMENTS_KEY, folio] as const;

export const useAgreements = () =>
  useQuery({ queryKey: AGREEMENTS_KEY, queryFn: ({ signal }) => agreementRepository.list(signal) });

export const useAgreement = (folio: string) =>
  useQuery({ queryKey: detailKey(folio), queryFn: ({ signal }) => agreementRepository.get(folio, signal) });

function useStoreAgreement() {
  const queryClient = useQueryClient();
  return (agreement: Agreement) => {
    queryClient.setQueryData(detailKey(agreement.folio), agreement);
    // Not awaited: the operation already succeeded, however long the list takes to reload.
    void queryClient.invalidateQueries({ queryKey: AGREEMENTS_KEY, exact: true });
  };
}

export function useCreateAgreement() {
  const store = useStoreAgreement();
  // Never renewed: sending the same form twice must return the first agreement.
  const { keyFor } = useIdempotencyKey();
  return useMutation({
    mutationFn: (input: NewAgreement) => agreementRepository.create(input, keyFor(input)),
    onSuccess: store,
  });
}

export function useAgreementCommand({ folio, version, updatedAt }: AgreementSnapshot) {
  const queryClient = useQueryClient();
  const store = useStoreAgreement();
  const { keyFor, renew } = useIdempotencyKey();
  const seen = { folio, version, updatedAt };
  return useMutation({
    mutationFn: (command: AgreementCommand) =>
      agreementRepository.execute(seen, command, keyFor({ seen, command })),
    onSuccess: (updated) => {
      renew();
      store(updated);
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: detailKey(folio) }),
  });
}
