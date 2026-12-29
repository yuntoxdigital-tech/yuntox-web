'use client';

import { useId, type ReactNode } from 'react';
import { type FieldText } from './field-styles';
import { ModifiedMark } from './modified-mark';

interface ControlAttributes {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

/** Links label, hint and error with any control. */
export function Field({
  label,
  isLabelHidden,
  hint,
  error,
  isModified,
  children,
}: FieldText & { children: (control: ControlAttributes) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const markId = `${id}-modified`;
  // An error that says what the help already said is read once.
  const help = hint === error ? undefined : hint;
  const describedBy = [isModified && markId, error && errorId, help && hintId].filter(Boolean).join(' ');
  return (
    <div className="min-w-0">
      <div className={isLabelHidden ? 'sr-only' : 'flex flex-wrap items-center gap-x-2'}>
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
          {label}
        </label>
        {isModified ? <ModifiedMark id={markId} /> : null}
      </div>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy || undefined,
      })}
      {error ? (
        <p id={errorId} className="mt-1.5 text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
      {help ? (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}
