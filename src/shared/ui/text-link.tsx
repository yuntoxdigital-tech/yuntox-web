import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { STYLE } from './link-style';

export const TextLink = ({
  href,
  onClick,
  children,
}: {
  href: Route;
  onClick?: () => void;
  children: ReactNode;
}) => (
  <Link href={href} {...(onClick ? { onClick } : {})} className={STYLE}>
    {children}
  </Link>
);
