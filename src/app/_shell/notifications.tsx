'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useNotices } from '@/features/agreements/data/notice-queries';
import { useHasAcceptedDocuments } from '@/features/legal/data/consent-queries';
import { ROUTES } from '@/shared/config/routes';

/** The bell: how many notices are unread, and the way to the notice center. */
export function Notifications() {
  const { data: notices = [] } = useNotices();
  const hasAccepted = useHasAcceptedDocuments();
  const count = hasAccepted ? notices.filter(({ isRead }) => !isRead).length : 0;
  const label = count ? `Avisos: ${count} sin leer` : 'Avisos';

  return (
    <Link
      href={ROUTES.notifications}
      aria-label={label}
      title={label}
      className="relative grid size-11 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-field active:bg-violet"
    >
      <Bell aria-hidden className="size-5" />
      {count ? (
        <span
          aria-hidden
          className="absolute top-1 right-0.5 min-w-4 rounded-full bg-popular px-1 text-center text-[10px] leading-4 font-extrabold text-ink"
        >
          {count > 9 ? '9+' : count}
        </span>
      ) : null}
    </Link>
  );
}
