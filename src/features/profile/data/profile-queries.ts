'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiOperation } from '@/shared/http/api-operation';
import { profileRepository } from './profile-repository';

export const PROFILE_KEY = ['profile'] as const;

export const useProfile = () =>
  useQuery({ queryKey: PROFILE_KEY, queryFn: ({ signal }) => profileRepository.load(signal) });

export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: apiOperation('Guardando el perfil…'),
    mutationFn: profileRepository.save,
    onSuccess: (profile) => queryClient.setQueryData(PROFILE_KEY, profile),
  });
}
