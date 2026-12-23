'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

const CONTROL =
  'w-full min-h-12 rounded-control border bg-white px-3.5 py-2.5 text-base transition-colors placeholder:text-muted [&[readonly]]:bg-field';
const controlClass = (hasError: boolean) =>
  classNames(CONTROL, hasError ? 'border-danger' : 'border-control');

interface FieldText {
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
}

interface ControlAttributes {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

/** Links label, hint and error with any control. */
function Field({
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

type NativeProps<Element extends 'input' | 'select'> = Omit<ComponentProps<Element>, 'id' | 'className'>;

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

export function PasswordField({ label, hint, error, ...props }: FieldText & NativeProps<'input'>) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <div className="relative">
          <input
            {...control}
            {...props}
            type={isVisible ? 'text' : 'password'}
            className={classNames(controlClass(Boolean(error)), 'pr-12')}
          />
          <button
            type="button"
            aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onClick={() => setIsVisible(!isVisible)}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-control text-muted hover:text-primary"
          >
            <Icon aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </Field>
  );
}

interface SelectFieldProps extends FieldText, NativeProps<'select'> {
  placeholder?: string;
  options: readonly string[];
}

export const SelectField = ({ label, hint, error, placeholder, options, ...props }: SelectFieldProps) => (
  <Field label={label} hint={hint} error={error}>
    {(control) => (
      <select {...control} {...props} className={controlClass(Boolean(error))}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    )}
  </Field>
);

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
