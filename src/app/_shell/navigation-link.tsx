'use client';

import { type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { classNames } from '@/shared/lib/class-names';

export interface Destination {
  href: Route;
  label: string;
  icon: LucideIcon;
}

export function NavigationLink({ href, label, icon: Icon }: Destination) {
  const isCurrent = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={classNames(
        'flex min-h-12 flex-col items-center justify-center gap-1 rounded-control px-1 text-xs font-semibold transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm',
        isCurrent ? 'text-primary lg:bg-violet' : 'text-muted hover:text-primary lg:hover:bg-field',
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      {/* With very large text the bottom bar keeps the icons and hides the labels from view only. */}
      <span className="tracking-tight whitespace-nowrap lg:tracking-normal @max-[18rem]:sr-only">
        {label}
      </span>
    </Link>
  );
}
