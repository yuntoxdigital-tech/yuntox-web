'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { notifyError } from '@/shared/ui/notify-error';
import { useCancelSigning } from '../data/signing-queries';
import { SIGNING_MESSAGES } from './signing-messages';

export function CancelSigningButton({ reference, folio }: { reference: string; folio: string }) {
  const [isAsking, setIsAsking] = useState(false);
  const cancel = useCancelSigning(folio);
  return (
    <>
      <Button variant="ghost" onClick={() => setIsAsking(true)}>
        Cancelar esta firma
      </Button>
      <ConfirmDialog
        isOpen={isAsking}
        title="¿Cancelar la firma?"
        confirmLabel="Sí, cancelar"
        isDestructive
        isPending={cancel.isPending}
        onClose={() => setIsAsking(false)}
        onConfirm={() =>
          cancel.mutate(reference, { onError: (error) => notifyError(error, SIGNING_MESSAGES) })
        }
      >
        <p className="text-muted">Los enlaces dejarán de funcionar. Podrás preparar un documento nuevo.</p>
      </ConfirmDialog>
    </>
  );
}
