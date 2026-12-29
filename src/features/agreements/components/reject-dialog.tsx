'use client';

import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Field } from '@/shared/ui/field';
import { controlClass } from '@/shared/ui/field-styles';
import { MAX_REASON_LENGTH } from '../domain/documents';

interface RejectDialogProps {
  label: string;
  isPending: boolean;
  onClose: () => void;
  onReject: (reason: string) => void;
}

export function RejectDialog({ label, isPending, onClose, onReject }: RejectDialogProps) {
  const [reason, setReason] = useState('');
  const [isMissing, setIsMissing] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  // With large text the dialog scrolls: the error has to come into view with its field.
  const showError = () => {
    setIsMissing(true);
    field.current?.querySelector('textarea')?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (isMissing) field.current?.scrollIntoView({ block: 'end' });
  }, [isMissing]);
  return (
    <ConfirmDialog
      isOpen
      title={`¿Rechazar ${label}?`}
      confirmLabel="Sí, rechazar"
      isDestructive
      isPending={isPending}
      onClose={onClose}
      onConfirm={() => (reason.trim() ? onReject(reason) : showError())}
    >
      <div ref={field}>
        <Field
          label="Motivo del rechazo"
          hint={`Lo lee la otra persona. Hasta ${MAX_REASON_LENGTH} caracteres.`}
          error={isMissing && !reason.trim() ? 'Escribe el motivo.' : undefined}
        >
          {(control) => (
            <textarea
              {...control}
              rows={3}
              maxLength={MAX_REASON_LENGTH}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={controlClass(isMissing && !reason.trim())}
            />
          )}
        </Field>
      </div>
    </ConfirmDialog>
  );
}
