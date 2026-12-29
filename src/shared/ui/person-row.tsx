import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

interface PersonRowProps {
  name: string;
  /** Their part in the loan. */
  role: string;
  /** Whether it is who is looking. */
  isOwn?: boolean;
  isHighlighted?: boolean;
  /** Under the name, such as why something was refused. */
  note?: ReactNode;
  /** At the end of the row: a state or an action. */
  children?: ReactNode;
}

/** A person of an agreement, with initials, name and part. */
export function PersonRow({ name, role, isOwn, isHighlighted, note, children }: PersonRowProps) {
  return (
    <li
      className={classNames(
        '@container py-3',
        isHighlighted && 'rounded-control border-2 border-popular bg-white px-3',
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-violet text-sm font-extrabold text-primary @max-[14rem]:hidden"
        >
          {initialsOf(name)}
        </span>
        <p className="min-w-0 flex-1 basis-32 wrap-anywhere">
          <span className="block font-semibold">
            {name}
            {isOwn ? ' (tú)' : ''}
          </span>
          <span className="block text-sm text-muted">{role}</span>
          {note}
        </p>
        {children}
      </div>
    </li>
  );
}
