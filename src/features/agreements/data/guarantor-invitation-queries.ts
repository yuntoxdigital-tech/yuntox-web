import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GuarantorAnswer } from '../domain/guarantor-invitation';
import type { Agreement } from '../domain/types';
import { guarantorInvitationRepository as repository } from './guarantor-invitation-repository';

const keyOf = (token: string) => ['guarantor-invitation', token] as const;

export const useInvitation = (token: string) =>
  useQuery({
    queryKey: keyOf(token),
    queryFn: ({ signal }) => repository.resolve(token, signal),
    staleTime: 0,
  });

export const useInvitationSummary = (token: string) =>
  useQuery({
    queryKey: [...keyOf(token), 'summary'],
    queryFn: ({ signal }) => repository.summary(token, signal),
    staleTime: 0,
  });

export const useRequestCode = (token: string) =>
  useMutation({
    meta: { loadingMessage: 'Pidiendo tu código…' },
    mutationFn: (phone: string) => repository.requestCode(token, phone),
  });

export function useVerifyCode(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { loadingMessage: 'Revisando tu código…' },
    mutationFn: ({ phone, code }: { phone: string; code: string }) => repository.verify(token, phone, code),
    onSuccess: ({ outcome }) =>
      outcome === 'ok' ? queryClient.invalidateQueries({ queryKey: keyOf(token) }) : undefined,
  });
}

export function useGuarantorAnswer(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { loadingMessage: 'Guardando tu respuesta…' },
    mutationFn: ({ seen, answer }: { seen: Agreement; answer: GuarantorAnswer }) =>
      repository.respond(token, seen, answer),
    onSuccess: (agreement) => queryClient.setQueryData([...keyOf(token), 'summary'], agreement),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keyOf(token) }),
  });
}
