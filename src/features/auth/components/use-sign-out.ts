'use client';

import { notifyError } from '@/shared/ui/notify-error';
import { ROUTES } from '@/shared/config/routes';
import { authGateway } from '../data/auth-gateway';

export function useSignOut() {
  return async () => {
    try {
      await authGateway.signOut();
      // Drafts and demo profiles must not wait for the next person who uses this tab.
      sessionStorage.clear();
      // A full navigation drops every cached response of the previous account.
      window.location.assign(ROUTES.landing);
    } catch (error) {
      notifyError(error);
    }
  };
}
