'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { notify } from '@/shared/ui/notify';
import type { Agreement } from '../domain/types';

/**
 * Once its own signature arrives, whoever records it, the guarantor is told and goes back to its tab.
 * `hasSigned` is undefined while unknown.
 */
export function useSignedNotice({ role }: Agreement, hasSigned: boolean | undefined): void {
  const router = useRouter();
  const wasMissing = useRef(false);
  useEffect(() => {
    if (role !== 'guarantor' || hasSigned === undefined) return;
    if (hasSigned && wasMissing.current) {
      notify('success', 'Acuerdo firmado con éxito');
      router.push(`${ROUTES.agreements}?role=guarantor`);
    }
    wasMissing.current = !hasSigned;
  }, [role, hasSigned, router]);
}
