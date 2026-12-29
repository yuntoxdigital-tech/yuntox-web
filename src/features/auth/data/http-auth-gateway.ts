import { z } from 'zod';
import { authRequest } from '@/shared/http/api-client';
import type { AuthGateway, CodeChallenge } from '../domain/types';

const nothing = z.unknown();
const challengeSchema = z.object({ id: z.string() });
const grantSchema = z.object({ token: z.string() });

async function requestChallenge(action: string, phone: string, body: object): Promise<CodeChallenge> {
  const { id } = await authRequest(action, { body: { phone, ...body }, schema: challengeSchema });
  return { id, phone };
}

export const httpAuthGateway: AuthGateway = {
  async signIn(credentials) {
    await authRequest('login', { body: credentials, schema: nothing });
  },
  startRegistration: ({ phone, password }) => requestChallenge('register-start', phone, { password }),
  resendRegistration: ({ id, phone }) => requestChallenge('register-resend', phone, { id }),
  async verifyRegistration({ id, phone }, code) {
    await authRequest('register-verify', { body: { id, phone, code }, schema: nothing });
  },
  async registerConfirmed(credentials, proof) {
    await authRequest('register-guarantor', { body: { ...credentials, proof }, schema: nothing });
  },
  startRecovery: (phone) => requestChallenge('recovery-start', phone, {}),
  verifyRecovery: ({ id, phone }, code) =>
    authRequest('recovery-verify', { body: { id, phone, code }, schema: grantSchema }),
  async resetPassword({ token }, password) {
    await authRequest('recovery-reset', { body: { token, password }, schema: nothing });
  },
  async signOut() {
    await authRequest('logout', { schema: nothing });
  },
};
