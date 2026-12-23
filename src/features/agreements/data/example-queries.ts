'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AGREEMENTS_KEY } from './agreement-queries';
import { demoAgreements } from './agreement-repository';

export function useExampleAgreements() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: 'add' | 'remove') =>
      action === 'add' ? demoAgreements?.addExamples() : demoAgreements?.removeExamples(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: AGREEMENTS_KEY }),
  });
}
