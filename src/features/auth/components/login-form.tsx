'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { PasswordField } from '@/shared/ui/field';
import { Notice } from '@/shared/ui/notice';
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
    try {
      await authGateway.signIn(credentials);
      window.location.assign(destination);
    } catch (error) {
      setError('root', { message: describeAuthError(error) });
    }
  });

  return (
    <form noValidate onSubmit={signIn} className="space-y-5">
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
      <PasswordField
        label="Contraseña"
        autoComplete="current-password"
        {...register('password')}
        error={errors.password?.message}
      />
      <p className="text-right">
        <Link
          href={ROUTES.recover}
          className="text-sm font-bold text-primary underline-offset-4 hover:underline"
        >
          Olvidé mi contraseña
        </Link>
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
        ¿Aún no tienes cuenta?{' '}
        <Link href={ROUTES.register} className="font-bold text-primary underline underline-offset-4">
          Crear cuenta
        </Link>
      </p>
    </form>
  );
}
