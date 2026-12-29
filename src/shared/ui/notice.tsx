import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

type NoticeTone = 'info' | 'warning' | 'error' | 'success';

const TONES: Record<NoticeTone, { icon: LucideIcon; className: string }> = {
  info: { icon: Info, className: 'bg-field text-navy' },
  warning: { icon: TriangleAlert, className: 'bg-accent-soft text-accent-strong' },
  error: { icon: CircleAlert, className: 'bg-danger-soft text-danger' },
  success: { icon: CircleCheck, className: 'bg-success-soft text-success' },
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children?: ReactNode;
}

export function Notice({ tone = 'info', title, children }: NoticeProps) {
  const { icon: Icon, className } = TONES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={classNames(
        'flex flex-wrap gap-x-3 gap-y-2 rounded-control p-[min(1rem,4vw)] text-sm leading-relaxed',
        className,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 basis-40">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={classNames(tone === 'info' && 'text-muted')}>{children}</div> : null}
      </div>
    </div>
  );
}
