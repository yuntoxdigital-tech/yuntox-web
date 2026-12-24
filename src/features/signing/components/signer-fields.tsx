'use client';

import type { UseFormReturn } from 'react-hook-form';
import { TextField } from '@/shared/ui/text-field';
import type { SignersForm } from './signers-form';

interface SignerFieldsProps {
  form: UseFormReturn<SignersForm>;
  index: number;
  label: string;
}

export function SignerFields({ form, index, label }: SignerFieldsProps) {
  const errors = form.formState.errors.signers?.[index];
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 font-semibold">{label}</legend>
      <TextField
        label="Nombre completo"
        placeholder="Ej. Ana López García"
        autoComplete="off"
        {...form.register(`signers.${index}.name`)}
        error={errors?.name?.message}
      />
      <TextField
        label="Correo"
        placeholder="nombre@correo.com"
        type="email"
        inputMode="email"
        autoComplete="off"
        {...form.register(`signers.${index}.email`)}
        error={errors?.email?.message}
      />
    </fieldset>
  );
}
