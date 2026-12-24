'use client';

import { IS_DEMO } from '@/shared/config/env';
import { AppError } from '@/shared/http/app-error';
import { notifyError } from '@/shared/ui/notify-error';
import { notify } from '@/shared/ui/notify';
import { useAgreementCommand } from '../data/agreement-queries';
import type { AgreementCommand } from '../domain/lifecycle';
import { describeEvent } from '../domain/labels';
import type { Agreement } from '../domain/types';
import { AGREEMENT_MESSAGES } from './agreement-messages';
import { warnTotalChange } from './warn-total-change';

interface ActionOptions {
  /** Replaces the message that the API's answer would show. */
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
    let updated: Agreement;
    try {
      updated = await command.mutateAsync(next);
    } catch (error) {
      const isOutdated = error instanceof AppError && error.code === 'stale-version';
      if (!(isAutomatic && isOutdated)) notifyError(error, AGREEMENT_MESSAGES);
      return;
    }
    const event = IS_DEMO ? undefined : updated.events.at(-1);
    const message = success ?? (event && `${describeEvent(event)}.`);
    if (message) notify('success', message);
    if (next.type === 'changeTerms') warnTotalChange(next.terms.quote, updated.quote);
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
