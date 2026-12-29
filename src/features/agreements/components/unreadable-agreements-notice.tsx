'use client';

import { Notice } from '@/shared/ui/notice';
import { useAgreements } from '../data/agreement-queries';
import { hasUnreadableAgreements } from '../data/http-agreement-repository';

/** The list leaves out what this version of the web cannot read, and it has to be said. */
export function UnreadableAgreementsNotice() {
  // Read again when the list arrives.
  useAgreements();
  return hasUnreadableAgreements() ? (
    <Notice tone="warning">Algunos de tus acuerdos no se pudieron mostrar. Intenta más tarde.</Notice>
  ) : null;
}
