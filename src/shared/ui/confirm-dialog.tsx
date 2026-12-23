'use client';

import { Button } from './button';
import { type DialogProps, Dialog } from './dialog';

interface ConfirmDialogProps extends Omit<DialogProps, 'footer'> {
  confirmLabel: string;
  isPending: boolean;
  isDestructive?: boolean;
  onConfirm: () => void;
}

export const ConfirmDialog = ({
  confirmLabel,
  isPending,
  isDestructive,
  onConfirm,
  ...dialog
}: ConfirmDialogProps) => (
  <Dialog
    {...dialog}
    footer={
      <>
        <Button variant="ghost" onClick={dialog.onClose}>
          Volver
        </Button>
        <Button variant={isDestructive ? 'danger' : 'primary'} isLoading={isPending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </>
    }
  />
);
