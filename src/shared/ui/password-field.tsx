'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { classNames } from '@/shared/lib/class-names';
import { type FieldText, type NativeProps, controlClass } from './field-styles';
import { Field } from './field';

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
