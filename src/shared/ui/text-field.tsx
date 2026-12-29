'use client';

import type { LucideIcon } from 'lucide-react';
import { classNames } from '@/shared/lib/class-names';
import { type FieldText, type NativeProps, controlClass } from './field-styles';
import { Field } from './field';

interface TextFieldProps extends FieldText, NativeProps<'input'> {
  prefix?: string;
  suffix?: string;
  icon?: LucideIcon;
}

export const TextField = ({
  label,
  isLabelHidden,
  hint,
  error,
  isModified,
  prefix,
  suffix,
  icon: Icon,
  ...props
}: TextFieldProps) => (
  <Field label={label} isLabelHidden={isLabelHidden} hint={hint} error={error} isModified={isModified}>
    {(control) => (
      <div className="@container relative">
        <div className="relative">
          {Icon ? (
            <span
              aria-hidden
              className="absolute inset-y-0 left-3.5 grid place-items-center text-muted @max-[16rem]:hidden"
            >
              <Icon className="size-4" />
            </span>
          ) : null}
          {prefix ? (
            <span aria-hidden className="absolute inset-y-0 left-3.5 grid place-items-center text-muted">
              {prefix}
            </span>
          ) : null}
          <input
            {...control}
            {...props}
            className={classNames(
              controlClass(Boolean(error), isModified),
              prefix && 'pl-8',
              Icon && '@min-[16rem]:pl-10',
              suffix && '@min-[12rem]:pr-20',
            )}
          />
        </div>
        {suffix ? (
          <span
            aria-hidden
            // In a narrow field, as with very large text, the unit goes below so the value can be read.
            className="block text-right text-sm text-muted @min-[12rem]:absolute @min-[12rem]:top-0 @min-[12rem]:right-3.5 @min-[12rem]:grid @min-[12rem]:h-12 @min-[12rem]:place-items-center"
          >
            {suffix}
          </span>
        ) : null}
      </div>
    )}
  </Field>
);
