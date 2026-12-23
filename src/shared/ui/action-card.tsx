import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

interface ActionCardProps {
  href: Route;
  icon: LucideIcon;
  title: string;
  description: string;
  note?: string;
}

export const ActionCard = ({ href, icon: Icon, title, description, note }: ActionCardProps) => (
  <Link
    href={href}
    className="group flex items-start gap-4 rounded-card border border-line bg-white p-5 shadow-card transition-colors hover:border-primary"
  >
    <span className="grid size-12 shrink-0 place-items-center rounded-control bg-field text-primary">
      <Icon aria-hidden className="size-6" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block font-extrabold">{title}</span>
      <span className="mt-1 block text-sm leading-relaxed text-muted">{description}</span>
      {note ? <span className="mt-2 block text-sm font-bold text-info">{note}</span> : null}
    </span>
    <ChevronRight
      aria-hidden
      className="mt-3 size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
    />
  </Link>
);
