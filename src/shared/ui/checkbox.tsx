'use client';

import { Lock } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { type NativeProps } from './field-styles';

interface CheckboxProps extends NativeProps<'input'> {
  label: ReactNode;
  description?: ReactNode;
  error?: string | undefined;
  /** Marked because something else needs it. It can still be focused and read, and does not change. */
  isLocked?: boolean;
}

export function Checkbox({ label, description, error, isLocked, onChange, ...props }: CheckboxProps) {
  const messageId = useId();
  const noteId = useId();
  const describedBy = [error && messageId, isLocked && noteId].filter(Boolean).join(' ');
  return (
    <div>
      {/* The size gives way before a long word is cut, as in the card titles. */}
      <label className="flex min-h-11 items-start gap-[min(0.75rem,3vw)] py-2 text-[min(0.875rem,7vw)]">
        <input
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          aria-disabled={isLocked || undefined}
          onChange={isLocked ? () => undefined : onChange}
          {...props}
          className="mt-0.5 size-5 shrink-0 accent-primary aria-disabled:cursor-not-allowed"
        />
        <span className="min-w-0">
          <span className="font-semibold">{label}</span>
          {description ? (
            <span id={noteId} className="mt-0.5 flex items-start gap-1.5 text-muted">
              {isLocked ? <Lock aria-hidden className="mt-0.5 size-4 shrink-0" /> : null}
              {description}
            </span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p id={messageId} role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
