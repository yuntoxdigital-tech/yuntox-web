'use client';

import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { announceSignOut, clearBrowserData } from '@/shared/lib/browser-data';
import { notifyError } from '@/shared/ui/notify-error';
import { toastAfterNavigation } from '@/shared/ui/toast-after-navigation';
import { authGateway } from '../data/auth-gateway';

export function useSignOut() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signOut = async () => {
    setIsSigningOut(true);
    try {
      await authGateway.signOut();
      clearBrowserData();
      announceSignOut();
      toastAfterNavigation('Sesión cerrada correctamente.');
      // A full navigation drops every cached response of the previous account.
      window.location.assign(ROUTES.landing);
    } catch (error) {
      setIsSigningOut(false);
      notifyError(error);
    }
  };
  return { signOut, isSigningOut };
}
