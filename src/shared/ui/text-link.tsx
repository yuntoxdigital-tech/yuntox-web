import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { STYLE } from './link-style';

export const TextLink = ({ href, children }: { href: Route; children: ReactNode }) => (
  <Link href={href} className={STYLE}>
    {children}
  </Link>
);
