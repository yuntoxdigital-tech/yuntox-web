import type { Route } from 'next';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

const STYLE =
  'inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-hover';

export const TextLink = ({ href, children }: { href: Route; children: ReactNode }) => (
  <Link href={href} className={STYLE}>
    {children}
  </Link>
);

export const ExternalTextLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className={STYLE}>
    {children}
  </a>
);

/** Looks like a link but acts on this page, for example opening a dialog. */
export const TextButton = (props: Omit<ComponentProps<'button'>, 'className' | 'type'>) => (
  <button type="button" className={STYLE} {...props} />
);
