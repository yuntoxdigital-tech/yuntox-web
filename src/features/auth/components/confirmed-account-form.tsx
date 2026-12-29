'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { loginPath, type ROUTES } from '@/shared/config/routes';
import { formatPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/button';
import { DraftNotice } from '@/shared/ui/draft-notice';
import { LegalConsent } from '@/shared/ui/legal-consent';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { PasswordField } from '@/shared/ui/password-field';
import { TextField } from '@/shared/ui/text-field';
import { TextLink } from '@/shared/ui/text-link';
import { authGateway } from '../data/auth-gateway';
import { registrationSchema } from '../domain/schemas';
import { reportAuthError } from './auth-messages';
import { PasswordChecklist } from './password-checklist';

interface ConfirmedAccountFormProps {
  /** Reads the confirmed phone and the proof of it when they are needed. */
  confirmed: () => Promise<{ phone: string; proof: string }>;
  phone: string;
  /** Where to sign in when the account already exists. */
  returnTo: ReturnType<(typeof ROUTES)['guarantorInvite']>;
  onCreated: () => void | Promise<void>;
}

/** An account for a phone that already received its code on an invitation. */
export function ConfirmedAccountForm({ confirmed, phone, returnTo, onCreated }: ConfirmedAccountFormProps) {
  const { register, control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { phone, password: '', accepted: false },
  });
  const { errors } = formState;
  const [isPending, setIsPending] = useState(false);
  const password = useWatch({ control, name: 'password' });

  const create = handleSubmit(async (values) => {
    setIsPending(true);
    try {
      const { proof } = await confirmed();
      await authGateway.registerConfirmed({ phone, password: values.password }, proof);
      await onCreated();
    } catch (error) {
      setError('root', { message: reportAuthError(error) });
      setIsPending(false);
    }
  });

  return (
    <form noValidate onSubmit={create} className="space-y-5">
      <LoadingOverlay isOpen={isPending} message="Creando tu cuenta…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <TextField label="Celular" value={formatPhone(phone)} readOnly hint="Ya lo confirmaste." />
      <PasswordField
        label="Crea una contraseña"
        placeholder="Mínimo 8 caracteres"
        autoComplete="new-password"
        {...register('password')}
        error={errors.password?.message}
      />
      <PasswordChecklist password={password} />
      <DraftNotice />
      <LegalConsent
        label="He leído y acepto los Términos y condiciones y el Aviso de privacidad (borradores)."
        {...register('accepted')}
        error={errors.accepted?.message}
      />
      <Button type="submit" fullWidth isLoading={isPending}>
        Crear cuenta y continuar
      </Button>
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta? <TextLink href={loginPath(returnTo)}>Iniciar sesión</TextLink>
      </p>
    </form>
  );
}
