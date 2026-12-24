import { useId, type ReactNode, type Ref } from 'react';
import { classNames } from '@/shared/lib/class-names';

interface CardProps {
  title?: string;
  /** For moving the focus to the title when the content that had it is replaced. */
  titleRef?: Ref<HTMLHeadingElement>;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}

export function Card({ title, titleRef, description, action, children }: CardProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={'rounded-card border border-line bg-white p-5 shadow-card sm:p-6'}
    >
      {title ? (
        <header
          className={classNames(
            'mb-4 flex flex-wrap justify-between gap-3',
            description ? 'items-start' : 'items-center',
          )}
        >
          <div className="min-w-0">
            <h2
              id={titleId}
              ref={titleRef}
              tabIndex={titleRef ? -1 : undefined}
              className="text-lg font-extrabold tracking-tight text-navy"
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
