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
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-2.5 text-center text-sm font-semibold transition-colors disabled:opacity-55 aria-busy:opacity-100';

/** `accent` moves an agreement forward. Every other main action is `primary`. */
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover active:bg-navy',
  accent: 'bg-accent text-ink hover:bg-accent-hover active:bg-accent-hover',
  secondary: 'border border-control bg-white text-primary hover:bg-field active:bg-violet',
  ghost: 'text-primary hover:bg-field active:bg-violet',
  danger: 'border border-danger bg-white text-danger hover:bg-danger-soft active:bg-danger-soft',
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

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'className' | 'aria-label'> {
  label: string;
  icon: LucideIcon;
}

export const IconButton = ({ label, icon: Icon, children, ...props }: IconButtonProps) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className="relative grid size-11 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-field active:bg-violet"
    {...props}
  >
    <Icon aria-hidden className="size-5" />
    {children}
  </button>
);
