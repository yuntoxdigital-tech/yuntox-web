'use client';

import { CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { notify } from '@/shared/ui/notify';
import { takePendingToast } from '@/shared/ui/toast-after-navigation';

const ICON = 'size-5';

export function Toasts() {
  useEffect(() => {
    const message = takePendingToast();
    if (message) notify('success', message);
  }, []);
  return (
    <Toaster
      position="top-center"
      expand
      closeButton
      containerAriaLabel="Avisos"
      icons={{
        success: <CircleCheck aria-hidden className={ICON} />,
        warning: <TriangleAlert aria-hidden className={ICON} />,
        error: <CircleAlert aria-hidden className={ICON} />,
        close: <X aria-hidden className="size-4" />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: 'Cerrar aviso',
        classNames: {
          toast:
            'flex w-full items-start gap-3 rounded-card border border-line bg-white p-4 pr-12 font-sans shadow-raised',
          icon: 'grid size-10 shrink-0 place-items-center rounded-full',
          success: '[&_[data-icon]]:bg-success-soft [&_[data-icon]]:text-success',
          warning: '[&_[data-icon]]:bg-accent-soft [&_[data-icon]]:text-accent-strong',
          error: '[&_[data-icon]]:bg-danger-soft [&_[data-icon]]:text-danger',
          content: 'min-w-0 flex-1',
          title: 'text-sm font-bold text-navy',
          description: 'mt-0.5 text-sm leading-relaxed text-muted',
          actionButton: 'min-h-11 shrink-0 self-center text-sm font-semibold text-primary underline',
          closeButton:
            'absolute top-2 right-2 grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-field',
        },
      }}
    />
  );
}
