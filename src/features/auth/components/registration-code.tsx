'use client';

import { ROUTES, withDestination } from '@/shared/config/routes';
import { toastAfterNavigation } from '@/shared/ui/toast-after-navigation';
import { authGateway } from '../data/auth-gateway';
import { DEMO_REGISTRATION_CODE } from '../data/demo-auth-gateway';
import { useAuthFlow } from './auth-flow';
import { CodeForm } from './code-form';
import { MissingStep } from './missing-step';

interface RegistrationCodeProps {
  destination: string;
  /** Runs once the account exists, with its session open. */
  onRegistered: () => Promise<unknown>;
}

export function RegistrationCode({ destination, onRegistered }: RegistrationCodeProps) {
  const { registration, update } = useAuthFlow();
  if (!registration) return <MissingStep href={withDestination(ROUTES.register, destination)} />;
  return (
    <CodeForm
      phone={registration.phone}
      demoCode={DEMO_REGISTRATION_CODE}
      onVerify={async (code) => {
        await authGateway.verifyRegistration(registration, code);
        // The account exists already: if this cannot be saved, it is asked for again on entering.
        await onRegistered().catch(() => undefined);
        toastAfterNavigation('Cuenta creada correctamente.');
        window.location.assign(withDestination(ROUTES.registerComplete, destination));
      }}
      onResend={async () => update({ registration: await authGateway.resendRegistration(registration) })}
    />
  );
}
