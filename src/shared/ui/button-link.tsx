import type { Route } from 'next';
import Link from 'next/link';
import { type Appearance, appearance } from './button-appearance';

interface ButtonLinkProps extends Appearance {
  href: Route;
  onClick?: () => void;
}

export const ButtonLink = ({
  href,
  onClick,
  variant,
  icon: Icon,
  trailingIcon: TrailingIcon,
  fullWidth,
  children,
}: ButtonLinkProps) => (
  <Link href={href} {...(onClick ? { onClick } : {})} className={appearance({ variant, fullWidth })}>
    {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
    {children}
    {TrailingIcon ? <TrailingIcon aria-hidden className="size-4 shrink-0" /> : null}
  </Link>
);
