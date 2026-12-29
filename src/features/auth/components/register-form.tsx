'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { ROUTES, withDestination } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { PasswordField } from '@/shared/ui/password-field';
import { DraftNotice } from '@/shared/ui/draft-notice';
import { LegalConsent } from '@/shared/ui/legal-consent';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { TextLink } from '@/shared/ui/text-link';
import { authGateway } from '../data/auth-gateway';
import { registrationSchema } from '../domain/schemas';
import { useAuthFlow } from './auth-flow';
import { reportAuthError } from './auth-messages';
import { PasswordChecklist } from './password-checklist';
import { PhoneField } from './phone-field';

export function RegisterForm({ destination }: { destination: string }) {
  const router = useRouter();
  const { update } = useAuthFlow();
  const { register, control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { phone: '', password: '', accepted: false },
  });
  const { errors } = formState;
  // Only while a service answers: validating an invalid form must not show the loader or take the focus.
  const [isPending, setIsPending] = useState(false);
  const password = useWatch({ control, name: 'password' });

  const start = handleSubmit(async (values) => {
    setIsPending(true);
    try {
      const { phone, password: chosenPassword } = values;
      update({ registration: await authGateway.startRegistration({ phone, password: chosenPassword }) });
      router.push(withDestination(ROUTES.registerCode, destination));
    } catch (error) {
      setError('root', { message: reportAuthError(error) });
    } finally {
      setIsPending(false);
    }
  });

  return (
    <form noValidate onSubmit={start} className="space-y-5">
      <LoadingOverlay isOpen={isPending} message="Creando tu cuenta…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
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
        Continuar
      </Button>
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta?{' '}
        <TextLink href={withDestination(ROUTES.login, destination)}>Iniciar sesión</TextLink>
      </p>
    </form>
  );
}
