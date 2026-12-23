'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/field';
import type { CreatorRole } from '../domain/types';

const schema = z.object({
  name: z.string().trim().min(2, 'Escribe el nombre de la otra persona.').max(80, 'Usa hasta 80 caracteres.'),
});

interface CounterpartyFormProps {
  role: CreatorRole;
  initialName?: string;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (name: string) => void;
}

export function CounterpartyForm({
  role,
  initialName = '',
  submitLabel,
  isPending,
  onSubmit,
}: CounterpartyFormProps) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: initialName },
  });
  return (
    <Card title="¿Con quién es el acuerdo?">
      <form noValidate onSubmit={handleSubmit(({ name }) => onSubmit(name))} className="space-y-5">
        <TextField
          label={role === 'borrower' ? 'Nombre de quien te prestará' : 'Nombre de quien recibirá el préstamo'}
          placeholder="Ej. Daniela García"
          autoComplete="off"
          {...register('name')}
          error={formState.errors.name?.message}
        />
        <Button type="submit" fullWidth isLoading={isPending}>
          {submitLabel}
        </Button>
      </form>
    </Card>
  );
}
