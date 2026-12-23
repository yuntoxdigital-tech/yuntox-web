'use client';

import { useId, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';
import { type FieldText } from './field-styles';

interface ControlAttributes {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

/** Links label, hint and error with any control. */
export function Field({
  label,
  hint,
  error,
  children,
}: FieldText & { children: (control: ControlAttributes) => ReactNode }) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? messageId : undefined,
      })}
      {error || hint ? (
        <p
          id={messageId}
          className={classNames('mt-1.5 text-sm', error ? 'font-semibold text-danger' : 'text-muted')}
        >
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}
