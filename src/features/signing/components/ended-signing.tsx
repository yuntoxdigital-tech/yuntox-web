'use client';

import { describeError } from '@/shared/http/app-error';
import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';
import { notifyError } from '@/shared/ui/notify-error';
import { useForgetSigning } from '../data/signing-queries';
import { SIGNING_MESSAGES } from './signing-messages';

/** Explains why a prepared signing disappeared, before offering a new one. */
export function EndedSigning({
  folio,
  error,
  canRestart,
}: {
  folio: string;
  error: unknown;
  canRestart: boolean;
}) {
  const forget = useForgetSigning(folio);
  return (
    <div className="space-y-4">
      <Notice tone="warning">{describeError(error, SIGNING_MESSAGES)}</Notice>
      {canRestart ? (
        <Button onClick={() => forget.mutate(undefined, { onError: (failure) => notifyError(failure) })}>
          Preparar la firma de nuevo
        </Button>
      ) : null}
    </div>
  );
}
