import type { ComponentProps } from 'react';
import { TextField } from '@/shared/ui/field';

type PhoneFieldProps = Omit<ComponentProps<typeof TextField>, 'label' | 'type'>;

export const PhoneField = (props: PhoneFieldProps) => (
  <TextField
    label="Número de celular"
    hint="10 dígitos, sin +52."
    type="tel"
    inputMode="numeric"
    autoComplete="tel-national"
    maxLength={10}
    {...props}
  />
);
