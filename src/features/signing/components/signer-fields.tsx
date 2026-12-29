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
    <fieldset className="@container min-w-0">
      <legend className="mb-3 font-semibold">{label}</legend>
      {/* Side by side only when the card, not the window, has room for both. */}
      <div className="grid gap-4 @lg:grid-cols-2">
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
      </div>
    </fieldset>
  );
}
