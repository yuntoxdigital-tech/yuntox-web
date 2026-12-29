'use client';

import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { SelectField } from '@/shared/ui/select-field';
import { TextField } from '@/shared/ui/text-field';
import { REFERENCE_RELATIONS, type PersonalReference } from '../domain/documents';

export interface ReferencesValues {
  references: PersonalReference[];
}

interface ReferenceFieldsProps {
  index: number;
  register: UseFormRegister<ReferencesValues>;
  errors: FieldErrors<ReferencesValues>;
}

export function ReferenceFields({ index, register, errors }: ReferenceFieldsProps) {
  const error = errors.references?.[index];
  const number = index + 1;
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 font-semibold">Referencia {number}</legend>
      <TextField
        label={`Nombre de la referencia ${number}`}
        placeholder="Nombre y apellido"
        autoComplete="off"
        error={error?.name?.message}
        {...register(`references.${index}.name`)}
      />
      <SelectField
        label={`Relación con la referencia ${number}`}
        placeholder="Elige la relación"
        options={REFERENCE_RELATIONS}
        error={error?.relation?.message}
        {...register(`references.${index}.relation`)}
      />
      <TextField
        label={`WhatsApp de la referencia ${number} (10 dígitos)`}
        placeholder="55 0000 0000"
        inputMode="tel"
        autoComplete="off"
        error={error?.whatsapp?.message}
        {...register(`references.${index}.whatsapp`)}
      />
    </fieldset>
  );
}
