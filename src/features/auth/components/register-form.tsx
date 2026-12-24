'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { PasswordField } from '@/shared/ui/password-field';
import { LegalConsent } from '@/shared/ui/legal-consent';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { Notice } from '@/shared/ui/notice';
import { TextLink } from '@/shared/ui/text-link';
import { authGateway } from '../data/auth-gateway';
import { DEMO_NEW_ACCOUNT } from '../data/demo-auth-gateway';
import { registrationSchema } from '../domain/schemas';
import { useAuthFlow } from './auth-flow';
import { describeAuthError } from './auth-messages';
import { PasswordChecklist } from './password-checklist';
import { PhoneField } from './phone-field';

export function RegisterForm() {
  const router = useRouter();
  const { update } = useAuthFlow();
  const { register, control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { phone: '', password: '', accepted: false },
  });
  const { errors, isSubmitting } = formState;
  const password = useWatch({ control, name: 'password' });

  const start = handleSubmit(async (values) => {
    try {
      const { phone, password: chosenPassword } = values;
      update({ registration: await authGateway.startRegistration({ phone, password: chosenPassword }) });
      router.push(ROUTES.registerCode);
    } catch (error) {
      setError('root', { message: describeAuthError(error) });
    }
  });

  return (
    <form noValidate onSubmit={start} className="space-y-5">
      <LoadingOverlay isOpen={isSubmitting} message="Creando tu cuenta…" />
      {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
      <PhoneField {...register('phone')} error={errors.phone?.message} />
      <PasswordField
        label="Crea una contraseña"
        autoComplete="new-password"
        {...register('password')}
        error={errors.password?.message}
      />
      <PasswordChecklist password={password} />
      <LegalConsent
        label="He leído y acepto las condiciones de demostración de YUNTOX."
        {...register('accepted')}
        error={errors.accepted?.message}
      />
      <Button type="submit" fullWidth isLoading={isSubmitting}>
        Continuar
      </Button>
      {IS_DEMO ? (
        <Button variant="secondary" fullWidth onClick={() => reset({ ...DEMO_NEW_ACCOUNT, accepted: true })}>
          Usar datos de prueba
        </Button>
      ) : null}
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta? <TextLink href={ROUTES.login}>Iniciar sesión</TextLink>
      </p>
    </form>
  );
}
