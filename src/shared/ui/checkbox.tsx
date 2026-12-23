'use client';

import { useId, type ReactNode } from 'react';
import { type NativeProps } from './field-styles';

interface CheckboxProps extends NativeProps<'input'> {
  label: ReactNode;
  description?: ReactNode;
  error?: string | undefined;
}

export function Checkbox({ label, description, error, ...props }: CheckboxProps) {
  const messageId = useId();
  return (
    <div>
      <label className="flex min-h-11 items-start gap-3 py-2 text-sm">
        <input
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          {...props}
          className="mt-0.5 size-5 shrink-0 accent-primary"
        />
        <span>
          <span className="font-semibold">{label}</span>
          {description ? <span className="mt-0.5 block text-muted">{description}</span> : null}
        </span>
      </label>
      {error ? (
        <p id={messageId} className="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
