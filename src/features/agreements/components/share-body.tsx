'use client';

import { ROUTES } from '@/shared/config/routes';
import { Notice } from '@/shared/ui/notice';
import { TextLink } from '@/shared/ui/text-link';
import type { useShareLink } from '../data/share-link-queries';
import { FIRST_PAYMENT_PAST } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { ShareContent } from './share-content';
import type { Sharer } from './sharer-context';

interface ShareBodyProps {
  agreement: Agreement;
  isLate: boolean;
  sharer: Sharer;
  link: ReturnType<typeof useShareLink>;
}

/** Why it cannot be shared yet, what is still asked for, or the link. */
export function ShareBody({ agreement, isLate, sharer, link }: ShareBodyProps) {
  if (isLate)
    return (
      <div className="space-y-2">
        <Notice tone="error">{FIRST_PAYMENT_PAST} Cámbiala para poder compartir.</Notice>
        <TextLink href={ROUTES.edit(agreement.folio)}>Modificar acuerdo</TextLink>
      </div>
    );
  return sharer.isReady ? <ShareContent agreement={agreement} link={link} /> : sharer.form;
}
