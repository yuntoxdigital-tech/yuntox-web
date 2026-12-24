'use client';

import { AppError } from '@/shared/http/app-error';
import { notifyError } from '@/shared/ui/notify-error';
import { toast } from 'sonner';
import { useAgreementCommand } from '../data/agreement-queries';
import type { AgreementCommand } from '../domain/lifecycle';
import type { Agreement } from '../domain/types';
import { AGREEMENT_MESSAGES } from './agreement-messages';

interface ActionOptions {
  success?: string;
  onDone?: () => void;
  /** Nobody pressed a button: if the agreement changed meanwhile, showing it again is enough. */
  isAutomatic?: boolean;
}

/** Runs a command and reports the outcome the same way everywhere. */
export function useAgreementAction(agreement: Agreement) {
  const command = useAgreementCommand(agreement);

  // Awaited here because callbacks passed to `mutate` are dropped when the screen changes meanwhile.
  const execute = async (next: AgreementCommand, { success, onDone, isAutomatic }: ActionOptions) => {
    try {
      await command.mutateAsync(next);
    } catch (error) {
      const isOutdated = error instanceof AppError && error.code === 'stale-version';
      if (!(isAutomatic && isOutdated)) notifyError(error, AGREEMENT_MESSAGES);
      return;
    }
    if (success) toast.success(success);
    onDone?.();
  };

  return {
    isPending: command.isPending,
    /** Also true after it worked, for screens that leave next and must not change or repeat it meanwhile. */
    isBusy: command.isPending || command.isSuccess,
    isRunning: (type: AgreementCommand['type']) => command.isPending && command.variables.type === type,
    run: (next: AgreementCommand, options: ActionOptions = {}) => void execute(next, options),
  };
}

export type AgreementAction = ReturnType<typeof useAgreementAction>;
