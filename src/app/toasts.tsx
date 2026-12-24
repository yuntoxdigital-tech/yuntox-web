'use client';

import { useEffect } from 'react';
import { toast, Toaster } from 'sonner';
import { takePendingToast } from '@/shared/ui/toast-after-navigation';

export function Toasts() {
  useEffect(() => {
    const message = takePendingToast();
    if (message) toast.success(message);
  }, []);
  return <Toaster position="top-center" richColors closeButton containerAriaLabel="Avisos" />;
}
