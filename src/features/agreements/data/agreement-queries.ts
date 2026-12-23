'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import type { AgreementCommand } from '../domain/lifecycle';
import type { Agreement, NewAgreement } from '../domain/types';
import { agreementRepository, demoAgreements } from './agreement-repository';

const LIST_KEY = ['agreements'] as const;
const detailKey = (folio: string) => [...LIST_KEY, folio] as const;

export const useAgreements = () =>
  useQuery({ queryKey: LIST_KEY, queryFn: ({ signal }) => agreementRepository.list(signal) });

export const useAgreement = (folio: string) =>
  useQuery({ queryKey: detailKey(folio), queryFn: ({ signal }) => agreementRepository.get(folio, signal) });

/** Keeps the same key while an operation is retried and renews it once it succeeds. */
function useIdempotencyKey() {
  const key = useRef<string | null>(null);
  return {
    current: () => (key.current ??= crypto.randomUUID()),
    renew: () => {
      key.current = null;
    },
  };
}

function useStoreAgreement() {
  const queryClient = useQueryClient();
  return async (agreement: Agreement) => {
    queryClient.setQueryData(detailKey(agreement.folio), agreement);
    await queryClient.invalidateQueries({ queryKey: LIST_KEY, exact: true });
  };
}

export function useCreateAgreement() {
  const store = useStoreAgreement();
  const idempotency = useIdempotencyKey();
  return useMutation({
    mutationFn: (input: NewAgreement) => agreementRepository.create(input, idempotency.current()),
    onSuccess: (agreement) => {
      idempotency.renew();
      return store(agreement);
    },
  });
}

export function useAgreementCommand(agreement: Pick<Agreement, 'folio' | 'version'>) {
  const queryClient = useQueryClient();
  const store = useStoreAgreement();
  const idempotency = useIdempotencyKey();
  const lastCommand = useRef('');
  return useMutation({
    mutationFn: (command: AgreementCommand) => {
      // A different command is a new operation, even if the previous one failed.
      const signature = JSON.stringify(command);
      if (signature !== lastCommand.current) idempotency.renew();
      lastCommand.current = signature;
      return agreementRepository.execute(agreement, command, idempotency.current());
    },
    onSuccess: (updated) => {
      idempotency.renew();
      return store(updated);
    },
    onError: () => queryClient.invalidateQueries({ queryKey: detailKey(agreement.folio) }),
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
