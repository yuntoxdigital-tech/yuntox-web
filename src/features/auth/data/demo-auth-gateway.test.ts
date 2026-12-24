import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthGateway } from '../domain/types';
import {
  createDemoAuthGateway,
  DEMO_ACCOUNT,
  DEMO_RECOVERY_CODE,
  DEMO_REGISTRATION_CODE,
} from './demo-auth-gateway';

const DEMO_NEW_ACCOUNT = { phone: '5500000001', password: 'Demo2026!' };

const settle = async <Value>(promise: Promise<Value>): Promise<Value> => {
  promise.catch(() => undefined);
  await vi.advanceTimersByTimeAsync(500);
  return promise;
};

let gateway: AuthGateway;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('document', { cookie: '' });
  gateway = createDemoAuthGateway();
});

describe('registration', () => {
  it('rejects a wrong code, then creates an account that can sign in', async () => {
    const challenge = await settle(gateway.startRegistration(DEMO_NEW_ACCOUNT));
    await expect(settle(gateway.verifyRegistration(challenge, '000000'))).rejects.toMatchObject({
      code: 'invalid-code',
    });
    await settle(gateway.verifyRegistration(challenge, DEMO_REGISTRATION_CODE));
    await expect(settle(gateway.signIn(DEMO_NEW_ACCOUNT))).resolves.toBeUndefined();
  });

  it('invalidates the previous code when a new one is requested', async () => {
    const first = await settle(gateway.startRegistration(DEMO_NEW_ACCOUNT));
    await settle(gateway.resendRegistration(first));
    await expect(settle(gateway.verifyRegistration(first, DEMO_REGISTRATION_CODE))).rejects.toMatchObject({
      code: 'code-expired',
    });
  });

  it('expires after five minutes', async () => {
    const challenge = await settle(gateway.startRegistration(DEMO_NEW_ACCOUNT));
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    await expect(settle(gateway.verifyRegistration(challenge, DEMO_REGISTRATION_CODE))).rejects.toMatchObject(
      {
        code: 'code-expired',
      },
    );
    const renewed = await settle(gateway.resendRegistration(challenge));
    await settle(gateway.verifyRegistration(renewed, DEMO_REGISTRATION_CODE));
  });
});

describe('recovery', () => {
  it('replaces the password once', async () => {
    const challenge = await settle(gateway.startRecovery(DEMO_ACCOUNT.phone));
    const grant = await settle(gateway.verifyRecovery(challenge, DEMO_RECOVERY_CODE));
    await settle(gateway.resetPassword(grant, 'Nueva2026!'));
    await expect(settle(gateway.signIn(DEMO_ACCOUNT))).rejects.toMatchObject({ code: 'invalid-credentials' });
    await expect(settle(gateway.resetPassword(grant, 'Otra2026!'))).rejects.toMatchObject({
      code: 'code-expired',
    });
  });

  it('does not reveal or create unknown accounts', async () => {
    const phone = '5599999999';
    const challenge = await settle(gateway.startRecovery(phone));
    const grant = await settle(gateway.verifyRecovery(challenge, DEMO_RECOVERY_CODE));
    await settle(gateway.resetPassword(grant, 'Nueva2026!'));
    await expect(settle(gateway.signIn({ phone, password: 'Nueva2026!' }))).rejects.toMatchObject({
      code: 'invalid-credentials',
    });
  });
});
