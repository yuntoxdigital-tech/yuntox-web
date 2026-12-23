import { type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';

export interface Appearance {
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

export const appearance = ({ variant = 'primary', fullWidth }: Pick<Appearance, 'variant' | 'fullWidth'>) =>
  classNames(BASE, VARIANTS[variant], fullWidth && 'w-full');
