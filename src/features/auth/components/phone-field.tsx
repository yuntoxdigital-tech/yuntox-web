import type { ComponentProps } from 'react';
import { TextField } from '@/shared/ui/text-field';

type PhoneFieldProps = Omit<ComponentProps<typeof TextField>, 'label' | 'type'>;

export const PhoneField = (props: PhoneFieldProps) => (
  <TextField
    label="Número de celular"
    placeholder="Ej. 5512345678"
    hint="10 dígitos, sin +52."
    type="tel"
    inputMode="numeric"
    autoComplete="tel-national"
    {...props}
  />
);
