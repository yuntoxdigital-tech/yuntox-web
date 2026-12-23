'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/text-field';
import type { CreatorRole } from '../domain/types';

const schema = z.object({
  name: z.string().trim().min(2, 'Escribe el nombre de la otra persona.').max(80, 'Usa hasta 80 caracteres.'),
});

interface CounterpartyFormProps {
  role: CreatorRole;
  name: string;
  /** The owner keeps the name, because the form disappears while the loan is recalculated. */
  onNameChange: (name: string) => void;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (name: string) => void;
}

export function CounterpartyForm({
  role,
  name,
  onNameChange,
  submitLabel,
  isPending,
  onSubmit,
}: CounterpartyFormProps) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name },
  });
  return (
    <Card title="¿Con quién es el acuerdo?">
      <form noValidate onSubmit={handleSubmit((values) => onSubmit(values.name))} className="space-y-5">
        <TextField
          label={role === 'borrower' ? 'Nombre de quien te prestará' : 'Nombre de quien recibirá el préstamo'}
          placeholder="Ej. Daniela García"
          autoComplete="off"
          {...register('name', {
            onChange: (event: ChangeEvent<HTMLInputElement>) => onNameChange(event.target.value),
          })}
          error={formState.errors.name?.message}
        />
        <Button type="submit" fullWidth isLoading={isPending}>
          {submitLabel}
        </Button>
      </form>
    </Card>
  );
}
