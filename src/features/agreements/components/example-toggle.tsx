'use client';

import { notifyError } from '@/shared/ui/notify-error';
import { IS_DEMO } from '@/shared/config/env';
import { Button } from '@/shared/ui/button';
import { useExampleAgreements } from '../data/example-queries';
import { AGREEMENT_MESSAGES } from './agreement-messages';

export function ExampleToggle({ hasExamples }: { hasExamples: boolean }) {
  const examples = useExampleAgreements();
  if (!IS_DEMO) return null;
  return (
    <Button
      variant="secondary"
      isLoading={examples.isPending}
      onClick={() =>
        examples.mutate(hasExamples ? 'remove' : 'add', {
          onError: (error) => notifyError(error, AGREEMENT_MESSAGES),
        })
      }
    >
      {hasExamples ? 'Quitar ejemplos' : 'Cargar ejemplos'}
    </Button>
  );
}
