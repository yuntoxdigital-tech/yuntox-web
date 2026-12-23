'use client';

import { classNames } from '@/shared/lib/class-names';
import { type FieldText, type NativeProps, controlClass } from './field-styles';
import { Field } from './field';

interface TextFieldProps extends FieldText, NativeProps<'input'> {
  prefix?: string;
  suffix?: string;
}

export const TextField = ({ label, hint, error, prefix, suffix, ...props }: TextFieldProps) => (
  <Field label={label} hint={hint} error={error}>
    {(control) => (
      <div className="relative">
        {prefix ? (
          <span aria-hidden className="absolute inset-y-0 left-3.5 grid place-items-center text-muted">
            {prefix}
          </span>
        ) : null}
        <input
          {...control}
          {...props}
          className={classNames(controlClass(Boolean(error)), prefix && 'pl-8', suffix && 'pr-20')}
        />
        {suffix ? (
          <span
            aria-hidden
            className="absolute inset-y-0 right-3.5 grid place-items-center text-sm text-muted"
          >
            {suffix}
          </span>
        ) : null}
      </div>
    )}
  </Field>
);
