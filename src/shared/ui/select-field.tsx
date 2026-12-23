'use client';

import { type FieldText, type NativeProps, controlClass } from './field-styles';
import { Field } from './field';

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
