'use client';

import { useEffect, useRef } from 'react';
import { BrandLoader } from './brand-loader';

interface LoadingOverlayProps {
  isOpen: boolean;
  message: string;
}

/** Long enough to read the message. Without it, fast answers would look like a flash. */
const MIN_VISIBLE_MS = 600;

/** Covers the whole screen while a service answers. A modal dialog, so it also covers other dialogs. */
export function LoadingOverlay({ isOpen, message }: LoadingOverlayProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const openedAt = useRef(0);

  useEffect(() => {
    const dialog = ref.current;
    if (!isOpen) {
      const remaining = openedAt.current + MIN_VISIBLE_MS - Date.now();
      const timer = setTimeout(() => dialog?.close(), Math.max(0, remaining));
      return () => clearTimeout(timer);
    }
    if (!dialog?.open) {
      openedAt.current = Date.now();
      dialog?.showModal();
    }
    // Going back to a page that the browser kept in memory would show it loading forever.
    const reloadIfRestored = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', reloadIfRestored);
    return () => window.removeEventListener('pageshow', reloadIfRestored);
  }, [isOpen]);

  // A screen can leave while it loads. Closing tells whoever waits in `afterLoading`.
  useEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      data-loader
      aria-label={message}
      onCancel={(event) => event.preventDefault()}
      className="h-dvh max-h-none w-screen max-w-none place-items-center bg-white/85 backdrop-blur-xs outline-none backdrop:bg-transparent open:grid"
    >
      <BrandLoader message={message} />
    </dialog>
  );
}
