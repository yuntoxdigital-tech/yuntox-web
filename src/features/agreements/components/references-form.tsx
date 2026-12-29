'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/shared/ui/button';
import { referencesSchema, type PersonalReference } from '../domain/documents';
import { ReferenceFields, type ReferencesValues } from './reference-fields';

const EMPTY: PersonalReference = { name: '', relation: '', whatsapp: '' };

interface ReferencesFormProps {
  saved: PersonalReference[] | undefined;
  isPending: boolean;
  onSave: (references: PersonalReference[]) => void;
}

export function ReferencesForm({ saved, isPending, onSave }: ReferencesFormProps) {
  const formSchema = z.object({ references: referencesSchema });
  const {
    register,
    setFocus,
    handleSubmit,
    formState: { errors },
  } = useForm<ReferencesValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { references: saved ?? [EMPTY, EMPTY] },
  });
  // Opened by a button that is gone by now.
  useEffect(() => setFocus('references.0.name'), [setFocus]);
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit(({ references }) => onSave(references))}>
      <p className="text-sm text-muted">
        Son 2 personas que te conocen. Avísales que compartirás su contacto con la otra parte.
      </p>
      {[0, 1].map((index) => (
        <ReferenceFields key={index} index={index} register={register} errors={errors} />
      ))}
      <Button type="submit" variant="secondary" fullWidth disabled={isPending}>
        Guardar referencias
      </Button>
    </form>
  );
}
