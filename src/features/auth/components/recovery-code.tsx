'use client';

import { useRouter } from 'next/navigation';
import { ROUTES } from '@/shared/config/routes';
import { authGateway } from '../data/auth-gateway';
import { DEMO_RECOVERY_CODE } from '../data/demo-auth-gateway';
import { useAuthFlow } from './auth-flow';
import { CodeForm } from './code-form';
import { MissingStep } from './missing-step';

export function RecoveryCode() {
  const router = useRouter();
  const { recovery, update } = useAuthFlow();
  if (!recovery) return <MissingStep href={ROUTES.recover} />;
  return (
    <CodeForm
      phone={recovery.phone}
      demoCode={DEMO_RECOVERY_CODE}
      onVerify={async (code) => {
        update({ grant: await authGateway.verifyRecovery(recovery, code) });
        router.push(ROUTES.recoverPassword);
      }}
      onResend={async () => update({ recovery: await authGateway.startRecovery(recovery.phone) })}
    />
  );
}
