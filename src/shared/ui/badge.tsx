import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

export type BadgeTone = 'neutral' | 'primary' | 'accent' | 'success' | 'danger' | 'info';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-field text-muted',
  primary: 'bg-violet text-primary',
  accent: 'bg-accent-soft text-accent-strong',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

export const Badge = ({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) => (
  <span
    className={classNames(
      'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
      TONES[tone],
    )}
  >
    {children}
  </span>
);
