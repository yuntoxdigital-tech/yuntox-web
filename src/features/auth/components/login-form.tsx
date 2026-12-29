'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ROUTES, withDestination } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { PasswordField } from '@/shared/ui/password-field';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { toastAfterNavigation } from '@/shared/ui/toast-after-navigation';
import { TextLink } from '@/shared/ui/text-link';
import { authGateway } from '../data/auth-gateway';
import { signInSchema } from '../domain/schemas';
import { reportAuthError } from './auth-messages';
import { PhoneField } from './phone-field';

export function LoginForm({ destination }: { destination: string }) {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { phone: '', password: '' },
  });
  const { errors } = formState;
  // Only while a service answers: validating an invalid form must not show the loader or take the focus.
  const [isPending, setIsPending] = useState(false);

  const signIn = handleSubmit(async (credentials) => {
    if (!navigator.cookieEnabled) {
      setError('root', { message: 'Activa las cookies del navegador para iniciar sesión.' });
      return;
    }
    setIsPending(true);
    try {
      await authGateway.signIn(credentials);
      toastAfterNavigation('Sesión iniciada correctamente.');
      window.location.assign(destination);
    } catch (error) {
      setError('root', { message: reportAuthError(error) });
      setIsPending(false);
    }
  });

  return (
    <form noValidate onSubmit={signIn} className="space-y-5">
      <LoadingOverlay isOpen={isPending} message="Iniciando sesión…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
      <PasswordField
        label="Contraseña"
        placeholder="Escribe tu contraseña"
        autoComplete="current-password"
        {...register('password')}
        error={errors.password?.message}
      />
      <p className="text-right">
        <TextLink href={withDestination(ROUTES.recover, destination)}>Olvidé mi contraseña</TextLink>
      </p>
      <Button type="submit" fullWidth isLoading={isPending}>
        Iniciar sesión
      </Button>
      <p className="text-center text-sm text-muted">
        ¿Aún no tienes cuenta?{' '}
        <TextLink href={withDestination(ROUTES.register, destination)}>Crear cuenta</TextLink>
      </p>
    </form>
  );
}
