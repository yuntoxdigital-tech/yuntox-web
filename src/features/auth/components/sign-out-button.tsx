'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { IconButton } from '@/shared/ui/icon-button';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { useSignOut } from './use-sign-out';

/** The demo keeps its data in this browser only, so signing out deletes it and has to be confirmed. */
export function SignOutButton() {
  const { signOut, isSigningOut } = useSignOut();
  const [isConfirming, setIsConfirming] = useState(false);
  return (
    <>
      <IconButton
        label="Cerrar sesión"
        icon={LogOut}
        disabled={isSigningOut}
        onClick={() => (IS_DEMO ? setIsConfirming(true) : void signOut())}
      />
      <ConfirmDialog
        isOpen={isConfirming}
        title="¿Cerrar sesión?"
        confirmLabel="Sí, cerrar sesión"
        isPending={isSigningOut}
        onClose={() => setIsConfirming(false)}
        onConfirm={() => void signOut()}
      >
        <p className="text-sm leading-relaxed text-muted">
          Por privacidad se borrarán de este navegador tus acuerdos, tu perfil y las firmas de prueba en
          curso. No se pueden recuperar.
        </p>
      </ConfirmDialog>
      <LoadingOverlay isOpen={isSigningOut} message="Cerrando sesión…" />
    </>
  );
}
