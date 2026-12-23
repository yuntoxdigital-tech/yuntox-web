'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './button';

interface DialogProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/** The native element provides the focus trap, Escape key and inert background. */
export function Dialog({ isOpen, title, onClose, footer, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog?.open) dialog?.showModal();
    if (!isOpen) dialog?.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-card bg-white shadow-raised"
    >
      {isOpen ? (
        <div className="p-5 sm:p-6">
          <header className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-xl font-extrabold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              aria-label="Cerrar"
              onClick={onClose}
              className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-field"
            >
              <X aria-hidden className="size-5" />
            </button>
          </header>
          {children}
          {footer ? <footer className="mt-6 flex flex-wrap justify-end gap-3">{footer}</footer> : null}
        </div>
      ) : null}
    </dialog>
  );
}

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
