'use client';

import { useEffect } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { SIGNED_OUT_KEY } from '@/shared/lib/browser-data';

/** Signing out in one tab takes the others out too, with what they kept. */
export function SignOutListener() {
  useEffect(() => {
    const leave = ({ key, newValue }: StorageEvent) => {
      if (key !== SIGNED_OUT_KEY || newValue === null) return;
      sessionStorage.clear();
      window.location.assign(ROUTES.landing);
    };
    window.addEventListener('storage', leave);
    return () => window.removeEventListener('storage', leave);
  }, []);
  return null;
}
