'use client';

import { IS_DEMO } from '@/shared/config/env';
import { DEMO_ACCOUNT_COOKIE } from '@/shared/config/session';
import { readBrowserCookie } from '@/shared/lib/browser-cookie';
import { Notice } from '@/shared/ui/notice';
import { hasOutdatedAgreements } from '../data/demo-agreement-repository';
import { UnreadableAgreementsNotice } from './unreadable-agreements-notice';

/** Why the list may be missing agreements. Only rendered in the browser, once the list has been read. */
export function OutdatedAgreementsNotice() {
  if (!IS_DEMO) return <UnreadableAgreementsNotice />;
  return hasOutdatedAgreements(window.localStorage, readBrowserCookie(DEMO_ACCOUNT_COOKIE)) ? (
    <Notice tone="warning">
      Los acuerdos guardados con una versión anterior no se muestran: la tasa ahora corresponde a cada periodo
      de pago y sus cifras cambiarían de significado. Créalos de nuevo.
    </Notice>
  ) : null;
}
