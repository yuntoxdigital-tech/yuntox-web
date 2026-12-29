'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { ROUTES, withDestination } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { authGateway } from '../data/auth-gateway';
import { recoverySchema } from '../domain/schemas';
import { useAuthFlow } from './auth-flow';
import { reportAuthError } from './auth-messages';
import { PhoneField } from './phone-field';

export function RecoverForm({ destination }: { destination: string }) {
  const router = useRouter();
  const { update } = useAuthFlow();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(recoverySchema),
    defaultValues: { phone: '' },
  });
  const { errors } = formState;
  // Only while a service answers: validating an invalid form must not show the loader or take the focus.
  const [isPending, setIsPending] = useState(false);

  const start = handleSubmit(async ({ phone }) => {
    setIsPending(true);
    try {
      update({ recovery: await authGateway.startRecovery(phone) });
      router.push(withDestination(ROUTES.recoverCode, destination));
    } catch (error) {
      setError('root', { message: reportAuthError(error) });
    } finally {
      setIsPending(false);
    }
  });

  return (
    <form noValidate onSubmit={start} className="space-y-5">
      <LoadingOverlay isOpen={isPending} message="Enviando código…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
      <Button type="submit" fullWidth isLoading={isPending}>
        Enviar código
      </Button>
      <ButtonLink href={withDestination(ROUTES.login, destination)} variant="ghost" fullWidth>
        Volver a iniciar sesión
      </ButtonLink>
    </form>
  );
}
