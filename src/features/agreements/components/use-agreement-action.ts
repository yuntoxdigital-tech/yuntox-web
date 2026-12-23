'use client';

import { toast } from 'sonner';
import { useAgreementCommand } from '../data/agreement-queries';
import type { AgreementCommand } from '../domain/lifecycle';
import type { Agreement } from '../domain/types';
import { describeAgreementError } from './agreement-messages';

interface ActionOptions {
  success?: string;
  onDone?: () => void;
}

/** Runs a command and reports the outcome the same way everywhere. */
export function useAgreementAction(agreement: Agreement) {
  const command = useAgreementCommand(agreement);
  return {
    isPending: command.isPending,
    isRunning: (type: AgreementCommand['type']) => command.isPending && command.variables.type === type,
    run: (next: AgreementCommand, { success, onDone }: ActionOptions = {}) =>
      command.mutate(next, {
        onSuccess: () => {
          if (success) toast.success(success);
          onDone?.();
        },
        onError: (error) => toast.error(describeAgreementError(error)),
      }),
  };
}

export type AgreementAction = ReturnType<typeof useAgreementAction>;
