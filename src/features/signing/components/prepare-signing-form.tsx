'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { FileSignature } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { LoanTerms } from '@/shared/domain/loan';
import type { SignableDocument, SigningRequest } from '@/shared/domain/signing';
import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';
import { notifyError } from '@/shared/ui/notify-error';
import { usePrepareSigning } from '../data/signing-queries';
import { SignerFields } from './signer-fields';
import { signersFormSchema, type ExpectedSigner, type SignersForm } from './signers-form';
import { SIGNING_MESSAGES } from './signing-messages';

interface PrepareSigningFormProps {
  folio: string;
  terms: LoanTerms;
  creatorRole: SigningRequest['creatorRole'];
  expectedSigners: readonly ExpectedSigner[];
  documents: SignableDocument[];
  isEnabled: boolean;
}

export function PrepareSigningForm({
  folio,
  terms,
  creatorRole,
  expectedSigners,
  documents,
  isEnabled,
}: PrepareSigningFormProps) {
  const prepare = usePrepareSigning(folio);
  const form = useForm<SignersForm>({
    resolver: zodResolver(signersFormSchema),
    defaultValues: { signers: expectedSigners.map(({ party, name }) => ({ party, name, email: '' })) },
  });
  const submit = form.handleSubmit(({ signers }) =>
    prepare.mutate(
      { folio, creatorRole, terms, signers, documents },
      { onError: (error) => notifyError(error, SIGNING_MESSAGES) },
    ),
  );

  return (
    <form noValidate onSubmit={submit} className="space-y-6">
      <Notice tone="warning" title="Usa solo datos ficticios">
        Es un ambiente de pruebas. El documento incluye estos nombres y las condiciones del préstamo. Para
        recibir el enlace por correo usa una dirección tuya.
      </Notice>
      {expectedSigners.map(({ party, label }, index) => (
        <SignerFields key={party} form={form} index={index} label={label} />
      ))}
      <div className="flex flex-col sm:items-start">
        <Button type="submit" icon={FileSignature} disabled={!isEnabled} isLoading={prepare.isPending}>
          Preparar firma con DIGID
        </Button>
      </div>
      <p className="text-sm text-muted">
        {isEnabled
          ? `Crea ${documents.length > 1 ? 'los documentos' : 'el documento'} de prueba en DIGID. Nadie recibe un correo hasta que tú lo envíes.`
          : 'Completa primero la documentación, el pago y la participación del aval, si lo hay.'}
      </p>
    </form>
  );
}
