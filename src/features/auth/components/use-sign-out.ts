'use client';

import { toast } from 'sonner';
import { ROUTES } from '@/shared/config/routes';
import { describeError } from '@/shared/http/app-error';
import { authGateway } from '../data/auth-gateway';

export function useSignOut() {
  return async () => {
    try {
      await authGateway.signOut();
      // A full navigation drops every cached response of the previous account.
      window.location.assign(ROUTES.landing);
    } catch (error) {
      toast.error(describeError(error));
    }
  };
}
