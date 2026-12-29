import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

export type BadgeTone = 'neutral' | 'primary' | 'accent' | 'info' | 'success' | 'danger';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-field text-muted',
  primary: 'bg-violet text-primary',
  accent: 'bg-accent-soft text-accent-strong',
  info: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
};

interface BadgeProps {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: ReactNode;
}

export const Badge = ({ tone = 'neutral', icon: Icon, children }: BadgeProps) => (
  <span
    className={classNames(
      'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
      TONES[tone],
    )}
  >
    {Icon ? <Icon aria-hidden className="size-3.5 shrink-0" /> : null}
    {children}
  </span>
);
