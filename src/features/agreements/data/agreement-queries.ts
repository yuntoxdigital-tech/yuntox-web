'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { AgreementCommand } from '../domain/lifecycle';
import type { Agreement, AgreementSnapshot, NewAgreement } from '../domain/types';
import { agreementRepository, demoAgreements } from './agreement-repository';

const LIST_KEY = ['agreements'] as const;
const detailKey = (folio: string) => [...LIST_KEY, folio] as const;

export const useAgreements = () =>
  useQuery({ queryKey: LIST_KEY, queryFn: ({ signal }) => agreementRepository.list(signal) });

export const useAgreement = (folio: string) =>
  useQuery({ queryKey: detailKey(folio), queryFn: ({ signal }) => agreementRepository.get(folio, signal) });

/** Retrying the same content reuses the key. Any change in the content is a new operation. */
function useIdempotencyKey() {
  const last = useRef({ content: '', key: '' });
  return {
    keyFor: (payload: unknown): string => {
      const content = JSON.stringify(payload);
      if (content !== last.current.content) last.current = { content, key: crypto.randomUUID() };
      return last.current.key;
    },
    renew: () => {
      last.current = { content: '', key: '' };
    },
  };
}

function useStoreAgreement() {
  const queryClient = useQueryClient();
  return (agreement: Agreement) => {
    queryClient.setQueryData(detailKey(agreement.folio), agreement);
    // Not awaited: the operation already succeeded, however long the list takes to reload.
    void queryClient.invalidateQueries({ queryKey: LIST_KEY, exact: true });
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

export function useExampleAgreements() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: 'add' | 'remove') =>
      action === 'add' ? demoAgreements?.addExamples() : demoAgreements?.removeExamples(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LIST_KEY }),
  });
}
