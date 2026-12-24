'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { PasswordField } from '@/shared/ui/password-field';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { toastAfterNavigation } from '@/shared/ui/toast-after-navigation';
import { TextLink } from '@/shared/ui/text-link';
import { authGateway } from '../data/auth-gateway';
import { DEMO_ACCOUNT } from '../data/demo-auth-gateway';
import { signInSchema } from '../domain/schemas';
import { describeAuthError } from './auth-messages';
import { PhoneField } from './phone-field';

export function LoginForm({ destination }: { destination: string }) {
  const { register, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { phone: '', password: '' },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = formState;

  const signIn = handleSubmit(async (credentials) => {
    if (!navigator.cookieEnabled) {
      setError('root', { message: 'Activa las cookies del navegador para iniciar sesión.' });
      return;
    }
    try {
      await authGateway.signIn(credentials);
      toastAfterNavigation('Sesión iniciada. ¡Hola de nuevo!');
      window.location.assign(destination);
    } catch (error) {
      setError('root', { message: describeAuthError(error) });
    }
  });

  return (
    <form noValidate onSubmit={signIn} className="space-y-5">
      <LoadingOverlay isOpen={isSubmitting || isSubmitSuccessful} message="Iniciando sesión…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
      <PasswordField
        label="Contraseña"
        autoComplete="current-password"
        {...register('password')}
        error={errors.password?.message}
      />
      <p className="text-right">
        <TextLink href={ROUTES.recover}>Olvidé mi contraseña</TextLink>
      </p>
      <Button type="submit" fullWidth isLoading={isSubmitting || isSubmitSuccessful}>
        Iniciar sesión
      </Button>
      {IS_DEMO ? (
        <Button variant="secondary" fullWidth onClick={() => reset(DEMO_ACCOUNT)}>
          Usar cuenta de prueba
        </Button>
      ) : null}
      <p className="text-center text-sm text-muted">
        ¿Aún no tienes cuenta? <TextLink href={ROUTES.register}>Crear cuenta</TextLink>
      </p>
    </form>
  );
}
