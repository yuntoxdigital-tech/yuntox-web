import type { Route } from 'next';
import Link from 'next/link';
import { type Appearance, appearance } from './button-appearance';

interface ButtonLinkProps extends Appearance {
  href: Route;
}

export const ButtonLink = ({ href, variant, icon: Icon, fullWidth, children }: ButtonLinkProps) => (
  <Link href={href} className={appearance({ variant, fullWidth })}>
    {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
    {children}
  </Link>
);
