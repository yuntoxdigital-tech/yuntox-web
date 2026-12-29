'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { guarantorContactSchema } from '../domain/safeguards';
import type { AgreementAction } from './use-agreement-action';

const EMPTY = { name: '', whatsapp: '', email: '' };
type Errors = Partial<Record<keyof typeof EMPTY, string[] | undefined>>;

/** Another person to back the loan: the link of the earlier one stops working. */
export function GuarantorReplaceForm({ action, isFirst }: { action: AgreementAction; isFirst: boolean }) {
  const submit = isFirst ? 'Proponer aval' : 'Proponer otro aval';
  const [contact, setContact] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const field = (name: keyof typeof EMPTY) => ({
    value: contact[name],
    autoComplete: 'off',
    error: errors[name]?.[0],
    onChange: (event: { target: { value: string } }) =>
      setContact({ ...contact, [name]: event.target.value }),
  });

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = guarantorContactSchema.safeParse(contact);
        if (!parsed.success) return setErrors(parsed.error.flatten().fieldErrors);
        setErrors({});
        action.run(
          { type: 'replaceGuarantor', guarantorContact: parsed.data },
          { success: isFirst ? 'Aval propuesto.' : 'Nuevo aval propuesto. La liga anterior ya no funciona.' },
        );
      }}
    >
      <TextField
        label="Nombre completo del aval propuesto"
        placeholder="Ej. María López"
        {...field('name')}
      />
      <TextField
        label="WhatsApp del aval propuesto (10 dígitos)"
        placeholder="Ej. 5512345678"
        type="tel"
        inputMode="tel"
        {...field('whatsapp')}
      />
      <TextField
        label="Correo del aval propuesto"
        placeholder="nombre@correo.com"
        type="email"
        {...field('email')}
      />
      <Button type="submit" fullWidth isLoading={action.isRunning('replaceGuarantor')}>
        {submit}
      </Button>
    </form>
  );
}
