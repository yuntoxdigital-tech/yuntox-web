'use client';

import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/text-field';
import type { checkProtection, ProtectionDraft } from '../domain/protection-draft';
import type { SafeguardId } from '../domain/safeguards';

interface SupportFieldsProps {
  draft: ProtectionDraft;
  /** The version being corrected, to mark what differs. */
  original?: ProtectionDraft | undefined;
  errors: ReturnType<typeof checkProtection>['errors'];
  safeguards: readonly SafeguardId[];
  /** Only who asks for the loan writes them. */
  isContactAsked: boolean;
  contactDescription: string | null;
  isPledgeShown: boolean;
  onChange: (draft: ProtectionDraft) => void;
}

/** The guarantor and the pledge, as who asks for the loan describes them. */
export function SupportFields({
  draft,
  original,
  errors,
  safeguards,
  isContactAsked,
  contactDescription,
  isPledgeShown,
  onChange,
}: SupportFieldsProps) {
  const contactField = (field: keyof ProtectionDraft['contact']) => ({
    value: draft.contact[field],
    disabled: !isContactAsked,
    autoComplete: 'off',
    error: errors.contact[field]?.[0],
    isModified: isContactAsked && original !== undefined && original.contact[field] !== draft.contact[field],
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...draft, contact: { ...draft.contact, [field]: event.target.value } }),
  });
  const pledgeField = (field: keyof ProtectionDraft['pledge'], error: string | undefined) => ({
    value: draft.pledge[field],
    autoComplete: 'off',
    error,
    isModified: original !== undefined && original.pledge[field] !== draft.pledge[field],
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...draft, pledge: { ...draft.pledge, [field]: event.target.value } }),
  });

  return (
    <>
      {safeguards.includes('guarantor') ? (
        <Card title="Datos del aval" description={contactDescription}>
          <div className="space-y-5">
            <TextField
              label="Nombre completo del aval"
              placeholder="Ej. María López"
              {...contactField('name')}
            />
            <TextField
              label="WhatsApp del aval (10 dígitos)"
              type="tel"
              inputMode="tel"
              placeholder="Ej. 5512345678"
              {...contactField('whatsapp')}
            />
            <TextField
              label="Correo del aval"
              type="email"
              placeholder="nombre@correo.com"
              {...contactField('email')}
            />
          </div>
        </Card>
      ) : null}
      {isPledgeShown && safeguards.includes('pledge') ? (
        <Card title="Datos de la garantía">
          <div className="space-y-5">
            <TextField
              label="Describe el bien que dejas en garantía"
              {...pledgeField('description', errors.pledge.description?.[0])}
            />
            <TextField
              label="Valor aproximado del bien"
              prefix="$"
              suffix="MXN"
              inputMode="decimal"
              {...pledgeField('value', errors.pledge.valueCents?.[0])}
            />
          </div>
        </Card>
      ) : null}
    </>
  );
}
