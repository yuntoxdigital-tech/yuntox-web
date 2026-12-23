import { LoaderCircle, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';

interface Appearance {
  variant?: Variant;
  icon?: LucideIcon;
  fullWidth?: boolean;
  children: ReactNode;
}

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-2.5 text-center text-sm font-bold transition-colors disabled:opacity-55';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  accent: 'bg-accent-strong text-white hover:bg-accent-hover',
  secondary: 'border border-violet bg-white text-primary hover:bg-field',
  ghost: 'text-primary hover:bg-field',
  danger: 'border border-danger/40 bg-white text-danger hover:bg-danger-soft',
};

const appearance = ({ variant = 'primary', fullWidth }: Pick<Appearance, 'variant' | 'fullWidth'>) =>
  classNames(BASE, VARIANTS[variant], fullWidth && 'w-full');

interface ButtonProps extends Appearance, Omit<ComponentProps<'button'>, 'children' | 'className'> {
  isLoading?: boolean;
}

export function Button({
  variant,
  icon: Icon,
  fullWidth,
  isLoading = false,
  disabled,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={appearance({ variant, fullWidth })}
      {...props}
    >
      {isLoading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
      {Icon && !isLoading ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends Appearance {
  href: Route;
}

export const ButtonLink = ({ href, variant, icon: Icon, fullWidth, children }: ButtonLinkProps) => (
  <Link href={href} className={appearance({ variant, fullWidth })}>
    {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
    {children}
  </Link>
);
