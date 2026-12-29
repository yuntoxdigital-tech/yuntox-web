import type { LucideIcon } from 'lucide-react';
import { useId, type ReactNode, type Ref } from 'react';
import { classNames } from '@/shared/lib/class-names';

/** The text says the same as the color and the icon. */
const TONES = {
  plain: { card: 'border-line bg-white', icon: 'bg-field text-primary' },
  field: { card: 'border-violet bg-field', icon: 'bg-white text-primary' },
  accent: { card: 'border-popular bg-accent-soft', icon: 'bg-white text-accent-strong' },
} as const;

export type CardTone = keyof typeof TONES;

interface CardProps {
  title?: string;
  /** For moving the focus to the title when the content that had it is replaced. */
  titleRef?: Ref<HTMLHeadingElement>;
  description?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  tone?: CardTone;
  children?: ReactNode;
}

export function Card({
  title,
  titleRef,
  description,
  action,
  icon: Icon,
  tone = 'plain',
  children,
}: CardProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={classNames('rounded-card border p-[min(1.25rem,6vw)] shadow-card sm:p-6', TONES[tone].card)}
    >
      {title ? (
        <header
          className={classNames(
            // Without content below, no room is left for it.
            'mb-4 flex flex-wrap justify-between gap-3 last:mb-0',
            description || Icon ? 'items-start' : 'items-center',
          )}
        >
          {Icon ? (
            <span
              className={classNames(
                'grid size-10 shrink-0 place-items-center rounded-control',
                TONES[tone].icon,
              )}
            >
              <Icon aria-hidden className="size-5" />
            </span>
          ) : null}
          <div className={classNames('min-w-0', Icon && 'flex-1 basis-40')}>
            <h2
              id={titleId}
              ref={titleRef}
              tabIndex={titleRef ? -1 : undefined}
              // The size gives way before a long word is cut, as in the page titles.
              className="text-[min(1.125rem,9vw)] font-extrabold tracking-tight text-navy"
            >
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}
