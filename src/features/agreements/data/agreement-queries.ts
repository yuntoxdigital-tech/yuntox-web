'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiOperation } from '@/shared/http/api-operation';
import type { AgreementCommand } from '../domain/lifecycle';
import type { AgreementSnapshot, NewAgreement } from '../domain/types';
import { agreementRepository } from './agreement-repository';
import { AGREEMENTS_KEY, detailKey, storeAgreement } from './store-agreement';
import { useIdempotencyKey } from './use-idempotency-key';

export const useAgreements = () =>
  useQuery({ queryKey: AGREEMENTS_KEY, queryFn: ({ signal }) => agreementRepository.list(signal) });

export const useAgreement = (folio: string) =>
  useQuery({ queryKey: detailKey(folio), queryFn: ({ signal }) => agreementRepository.get(folio, signal) });

export function useCreateAgreement() {
  const queryClient = useQueryClient();
  // Never renewed: sending the same form twice must return the first agreement.
  const { keyFor } = useIdempotencyKey();
  return useMutation({
    meta: apiOperation('Guardando el acuerdo…', 'Acuerdo creado correctamente.'),
    mutationFn: (input: NewAgreement) => agreementRepository.create(input, keyFor(input)),
    onSuccess: (created) => storeAgreement(queryClient, created),
  });
}

export function useAgreementCommand({ folio, version, updatedAt }: AgreementSnapshot) {
  const queryClient = useQueryClient();
  const { keyFor, renew } = useIdempotencyKey();
  const seen = { folio, version, updatedAt };
  return useMutation({
    meta: apiOperation('Actualizando el acuerdo…'),
    mutationFn: (command: AgreementCommand) =>
      agreementRepository.execute(seen, command, keyFor({ seen, command })),
    onSuccess: (updated) => {
      renew();
      return storeAgreement(queryClient, updated);
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: detailKey(folio) }),
  });
}
