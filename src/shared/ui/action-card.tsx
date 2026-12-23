import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { classNames } from '@/shared/lib/class-names';

const CARD = '@container block rounded-card border border-line bg-white p-5 shadow-card';

interface ActionCardProps {
  /** Without a destination the card announces something that is not available yet. */
  href?: Route;
  icon: LucideIcon;
  title: string;
  description: string;
  note?: string;
}

export const ActionCard = ({ href, icon: Icon, title, description, note }: ActionCardProps) => {
  const content = (
    // The icon moves above the text when a large font leaves no room beside it.
    <span className="flex flex-col items-start gap-4 @3xs:flex-row">
      <span className="grid size-12 shrink-0 place-items-center rounded-control bg-field text-primary">
        <Icon aria-hidden className="size-6" />
      </span>
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block font-extrabold">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted">{description}</span>
        {note ? <span className="mt-2 block text-sm font-semibold text-info">{note}</span> : null}
      </span>
      {href ? (
        <ChevronRight
          aria-hidden
          className="mt-3 hidden size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 @3xs:block"
        />
      ) : null}
    </span>
  );
  if (!href) return <div className={CARD}>{content}</div>;
  return (
    <Link href={href} className={classNames(CARD, 'group transition-colors hover:border-primary')}>
      {content}
    </Link>
  );
};
