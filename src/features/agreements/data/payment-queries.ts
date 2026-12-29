'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiOperation } from '@/shared/http/api-operation';
import { paymentRepository } from './payment-repository';
import { useIdempotencyKey } from './use-idempotency-key';

const CONFIRMING_INTERVAL_MS = 5_000;

/** Only this answer says whether it was paid. While a confirmation is expected, it is asked again. */
export const usePaymentView = (token: string, isAwaiting: boolean) =>
  useQuery({
    queryKey: ['payment', token],
    queryFn: ({ signal }) => paymentRepository.resolve(token, signal),
    staleTime: 0,
    refetchInterval: ({ state }) => {
      const current = state.data?.state;
      return current === 'processing' || (isAwaiting && current === 'pending')
        ? CONFIRMING_INTERVAL_MS
        : false;
    },
  });

export function useCheckout(token: string) {
  const { keyFor } = useIdempotencyKey();
  return useMutation({
    meta: apiOperation('Abriendo la página de pago…'),
    mutationFn: () => paymentRepository.checkout(token, keyFor(token)),
  });
}

export const usePaymentLink = (folio: string) =>
  useQuery({
    queryKey: ['payment-link', folio],
    queryFn: ({ signal }) => paymentRepository.linkOf(folio, signal),
  });

export function useResendEmail(folio: string) {
  const queryClient = useQueryClient();
  const { keyFor, renew } = useIdempotencyKey();
  return useMutation({
    meta: apiOperation('Reenviando el correo…'),
    mutationFn: () => paymentRepository.resendEmail(folio, keyFor(folio)),
    onSuccess: (link) => {
      renew();
      queryClient.setQueryData(['payment-link', folio], link);
    },
  });
}
