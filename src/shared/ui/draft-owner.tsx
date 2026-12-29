'use client';

import { useState } from 'react';
import { claimDrafts } from '@/shared/lib/browser-data';
import { rememberOpenedAccount } from '@/shared/lib/opened-account';

/**
 * Has to come before whatever reads a draft: it runs while rendering, because an effect would run after the
 * screen already read them.
 */
export function DraftOwner({ account }: { account: string | null }) {
  useState(() => {
    if (typeof window === 'undefined') return;
    rememberOpenedAccount(account);
    claimDrafts(account);
  });
  return null;
}
