'use client';

import { businessDate } from '@/shared/lib/dates';
import { Notice } from '@/shared/ui/notice';
import { FIRST_PAYMENT_PAST, isFirstPaymentPast } from '../domain/rules';
import type { Agreement } from '../domain/types';

/** For whoever is about to accept. A suggestion: accepting is still possible. */
export function FirstPaymentPastNotice({ quote }: Pick<Agreement, 'quote'>) {
  if (!isFirstPaymentPast(quote, businessDate())) return null;
  return (
    <Notice tone="warning">{FIRST_PAYMENT_PAST} Conviene pedir ajustes para acordar fechas nuevas.</Notice>
  );
}
