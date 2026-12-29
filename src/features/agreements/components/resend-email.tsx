'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { notifyError } from '@/shared/ui/notify-error';
import { useResendEmail } from '../data/payment-queries';

/** Seconds left until a moment, counting down once a second. */
function useSecondsUntil(instant: string | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const left = instant ? Math.max(0, Math.ceil((Date.parse(instant) - now) / 1000)) : 0;
  useEffect(() => {
    if (!instant || Date.parse(instant) <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [instant]);
  return left;
}

export function ResendEmail({ folio, availableAt }: { folio: string; availableAt: string | undefined }) {
  const resend = useResendEmail(folio);
  const seconds = useSecondsUntil(availableAt);
  return (
    <div className="space-y-2">
      <Button
        variant="secondary"
        fullWidth
        disabled={seconds > 0}
        isLoading={resend.isPending}
        onClick={() => resend.mutate(undefined, { onError: (error) => notifyError(error) })}
      >
        Reenviar correo
      </Button>
      <p role="status" className="text-sm text-muted">
        {seconds > 0 ? `Podrás reenviarlo en ${seconds} segundos.` : ''}
      </p>
    </div>
  );
}
