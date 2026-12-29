'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { notify } from '@/shared/ui/notify';
import { ROUTES, withDestination } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { PasswordField } from '@/shared/ui/password-field';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { authGateway } from '../data/auth-gateway';
import { newPasswordSchema } from '../domain/schemas';
import { useAuthFlow } from './auth-flow';
import { AuthHeading } from './auth-heading';
import { reportAuthError } from './auth-messages';
import { MissingStep } from './missing-step';
import { PasswordChecklist } from './password-checklist';

export function NewPasswordForm({ destination }: { destination: string }) {
  const router = useRouter();
  const { grant } = useAuthFlow();
  const { register, control, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirmation: '' },
  });
  const { errors } = formState;
  // Only while a service answers: validating an invalid form must not show the loader or take the focus.
  const [isPending, setIsPending] = useState(false);
  const currentPassword = useWatch({ control, name: 'password' });
  if (!grant) return <MissingStep href={withDestination(ROUTES.recover, destination)} />;

  const save = handleSubmit(async ({ password }) => {
    setIsPending(true);
    try {
      await authGateway.resetPassword(grant, password);
      notify('success', 'Contraseña actualizada. Inicia sesión.');
      router.replace(withDestination(ROUTES.login, destination));
    } catch (error) {
      setError('root', { message: reportAuthError(error) });
    } finally {
      setIsPending(false);
    }
  });

  return (
    <form noValidate onSubmit={save} className="space-y-5">
      <LoadingOverlay isOpen={isPending} message="Guardando contraseña…" />
      <AuthHeading title="Crea una contraseña nueva">Úsala la próxima vez que inicies sesión.</AuthHeading>
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PasswordField
        label="Contraseña nueva"
        placeholder="Mínimo 8 caracteres"
        autoComplete="new-password"
        {...register('password')}
        error={errors.password?.message}
      />
      <PasswordChecklist password={currentPassword} />
      <PasswordField
        label="Confirma la contraseña"
        placeholder="Repite la contraseña"
        autoComplete="new-password"
        {...register('confirmation')}
        error={errors.confirmation?.message}
      />
      <Button type="submit" fullWidth isLoading={isPending}>
        Guardar contraseña
      </Button>
    </form>
  );
}
