'use client';

import { ROUTES } from '@/shared/config/routes';
import { toastAfterNavigation } from '@/shared/ui/toast-after-navigation';
import { authGateway } from '../data/auth-gateway';
import { DEMO_REGISTRATION_CODE } from '../data/demo-auth-gateway';
import { useAuthFlow } from './auth-flow';
import { CodeForm } from './code-form';
import { MissingStep } from './missing-step';

export function RegistrationCode() {
  const { registration, update } = useAuthFlow();
  if (!registration) return <MissingStep href={ROUTES.register} />;
  return (
    <CodeForm
      phone={registration.phone}
      demoCode={DEMO_REGISTRATION_CODE}
      onVerify={async (code) => {
        await authGateway.verifyRegistration(registration, code);
        toastAfterNavigation('Cuenta creada correctamente.');
        window.location.assign(ROUTES.registerComplete);
      }}
      onResend={async () => update({ registration: await authGateway.resendRegistration(registration) })}
    />
  );
}
