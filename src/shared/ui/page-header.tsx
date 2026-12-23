import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}

export const PageHeader = ({ eyebrow, title, description, action }: PageHeaderProps) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
    <div className="max-w-2xl min-w-0">
      {eyebrow ? <p className="mb-2 text-sm font-bold text-accent-strong">{eyebrow}</p> : null}
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      {description ? <p className="mt-2 leading-relaxed text-muted">{description}</p> : null}
    </div>
    {action}
  </header>
);
