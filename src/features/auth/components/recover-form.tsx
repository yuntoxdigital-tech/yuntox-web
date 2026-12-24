'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { authGateway } from '../data/auth-gateway';
import { recoverySchema } from '../domain/schemas';
import { useAuthFlow } from './auth-flow';
import { describeAuthError } from './auth-messages';
import { PhoneField } from './phone-field';

export function RecoverForm() {
  const router = useRouter();
  const { update } = useAuthFlow();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(recoverySchema),
    defaultValues: { phone: '' },
  });
  const { errors, isSubmitting } = formState;

  const start = handleSubmit(async ({ phone }) => {
    try {
      update({ recovery: await authGateway.startRecovery(phone) });
      router.push(ROUTES.recoverCode);
    } catch (error) {
      setError('root', { message: describeAuthError(error) });
    }
  });

  return (
    <form noValidate onSubmit={start} className="space-y-5">
      <LoadingOverlay isOpen={isSubmitting} message="Enviando código…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
      <Button type="submit" fullWidth isLoading={isSubmitting}>
        Enviar código
      </Button>
      <ButtonLink href={ROUTES.login} variant="ghost" fullWidth>
        Volver a iniciar sesión
      </ButtonLink>
    </form>
  );
}
