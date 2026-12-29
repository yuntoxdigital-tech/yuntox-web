'use client';

import { Ban, CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { notify } from '@/shared/ui/notify';
import { takePendingToast } from '@/shared/ui/toast-after-navigation';

const ICON = 'size-5';

export function Toasts() {
  useEffect(() => {
    const pending = takePendingToast();
    if (pending) notify(pending[1], pending[0]);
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
        info: <Ban aria-hidden className={ICON} />,
        close: <X aria-hidden className="size-4" />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: 'Cerrar aviso',
        // Icon, gaps and button in pixels, and the message goes under the icon when large text leaves it a
        // narrow column: the room is for the words.
        classNames: {
          toast:
            'flex w-full flex-wrap items-start gap-x-[12px] rounded-card border border-line bg-white p-4 pr-[56px] font-sans shadow-raised',
          icon: 'grid size-[40px] shrink-0 place-items-center rounded-full',
          success: '[&_[data-icon]]:bg-success-soft [&_[data-icon]]:text-success',
          warning: '[&_[data-icon]]:bg-accent-soft [&_[data-icon]]:text-accent-strong',
          error: '[&_[data-icon]]:bg-danger-soft [&_[data-icon]]:text-danger',
          info: '[&_[data-icon]]:bg-field [&_[data-icon]]:text-muted',
          content: 'min-w-0 flex-1 basis-[12rem] wrap-break-word',
          title: 'text-sm font-bold text-navy',
          description: 'mt-0.5 text-sm leading-relaxed text-muted',
          // On its own line, so the message keeps its width on small screens and with large text.
          actionButton:
            'min-h-11 basis-full pl-[52px] text-left text-sm font-semibold text-primary underline',
          closeButton:
            'absolute top-1.5 right-1.5 grid size-[44px] place-items-center rounded-full text-muted transition-colors hover:bg-field',
        },
      }}
    />
  );
}
