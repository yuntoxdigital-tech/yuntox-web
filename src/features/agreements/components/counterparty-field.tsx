import type { Ref } from 'react';
import { TextField } from '@/shared/ui/text-field';
import type { CreatorRole } from '../domain/types';

interface CounterpartyFieldProps {
  role: CreatorRole;
  value: string;
  onChange: (name: string) => void;
  error?: string | undefined;
  isModified?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/** Lives inside the calculator form, without counting as a change to the loan. */
export const CounterpartyField = ({ role, onChange, ...props }: CounterpartyFieldProps) => (
  <TextField
    label={role === 'borrower' ? 'Nombre del prestamista' : 'Nombre del receptor del préstamo'}
    placeholder="Ej. Daniela García"
    autoComplete="off"
    onChange={(event) => {
      // Renaming the person does not make the calculation obsolete.
      event.stopPropagation();
      onChange(event.target.value);
    }}
    {...props}
  />
);
