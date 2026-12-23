'use client';

import { useEffect } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { Button } from './button';
import { ButtonLink } from './button-link';
import { Notice } from './notice';

/** What Next.js gives to an error boundary. The digest finds the failure in the server log. */
export interface ErrorScreenProps {
  error: Error & { digest?: string };
  /** Asks the server again, unlike `reset`, which only draws the same failed result. */
  retry: () => void;
}

export function ErrorScreen({ error, retry }: ErrorScreenProps) {
  useEffect(() => reportError(error), [error]);
  return (
    <div className="mx-auto max-w-lg space-y-5 py-16 text-center">
      <Notice tone="error" title="Algo salió mal al mostrar esta página.">
        {error.digest ? `Código para soporte: ${error.digest}` : null}
      </Notice>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={retry}>Intentar de nuevo</Button>
        <ButtonLink href={ROUTES.landing} variant="ghost">
          Ir al inicio
        </ButtonLink>
      </div>
    </div>
  );
}
