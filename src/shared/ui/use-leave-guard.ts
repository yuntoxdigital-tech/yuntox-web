'use client';

import { useEffect } from 'react';

/**
 * Asks before leaving while something would be lost: closing or reloading, and following a link.
 * ponytail: the back button inside the site is not asked, the router gives no way to stop it.
 */
export function useLeaveGuard(isActive: boolean, question: string): void {
  useEffect(() => {
    if (!isActive) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      const opensElsewhere = event.metaKey || event.ctrlKey || link?.getAttribute('target') === '_blank';
      if (!link || link.hasAttribute('download') || opensElsewhere || window.confirm(question)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('beforeunload', onUnload);
    // Before the router reads the click.
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [isActive, question]);
}
