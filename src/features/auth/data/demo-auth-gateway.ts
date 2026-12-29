import { DEMO_ACCOUNT_COOKIE, DEMO_PHONE } from '@/shared/config/session';
import { AppError } from '@/shared/http/app-error';
import type { AuthGateway, CodeChallenge } from '../domain/types';

export const DEMO_ACCOUNT = { phone: DEMO_PHONE, password: 'Demo2026!' } as const;
export const DEMO_REGISTRATION_CODE = '842915';
export const DEMO_RECOVERY_CODE = '482610';

const LATENCY_MS = 400;
const CHALLENGE_LIFETIME_MS = 5 * 60_000;

interface PendingChallenge extends CodeChallenge {
  expiresAt: number;
  password?: string;
}

const respond = () => new Promise((resolve) => setTimeout(resolve, LATENCY_MS));

const writeSessionCookie = (phone: string): void => {
  document.cookie = `${DEMO_ACCOUNT_COOKIE}=${phone}; path=/; samesite=lax`;
};

/** Fictional accounts kept in memory: reloading the page forgets new accounts and passwords. */
export function createDemoAuthGateway(): AuthGateway {
  const passwords = new Map<string, string>([[DEMO_ACCOUNT.phone, DEMO_ACCOUNT.password]]);
  let pending: PendingChallenge | null = null;
  let grant: { token: string; phone: string } | null = null;

  const issue = (phone: string, password?: string): CodeChallenge => {
    const id = crypto.randomUUID();
    pending = { id, phone, expiresAt: Date.now() + CHALLENGE_LIFETIME_MS, ...(password ? { password } : {}) };
    return { id, phone };
  };

  const requirePending = ({ id }: CodeChallenge): PendingChallenge => {
    if (pending?.id !== id) throw new AppError('validation', 'code-expired');
    return pending;
  };

  const consume = (challenge: CodeChallenge, code: string, expectedCode: string): PendingChallenge => {
    const current = requirePending(challenge);
    if (Date.now() >= current.expiresAt) throw new AppError('validation', 'code-expired');
    if (code !== expectedCode) throw new AppError('validation', 'invalid-code');
    pending = null;
    return current;
  };

  return {
    async signIn({ phone, password }) {
      await respond();
      if (passwords.get(phone) !== password) throw new AppError('unauthorized', 'invalid-credentials');
      writeSessionCookie(phone);
    },
    async startRegistration({ phone, password }) {
      await respond();
      if (passwords.has(phone)) throw new AppError('conflict', 'account-exists');
      return issue(phone, password);
    },
    async resendRegistration(challenge) {
      await respond();
      const { phone, password } = requirePending(challenge);
      return issue(phone, password);
    },
    async verifyRegistration(challenge, code) {
      await respond();
      const { phone, password = '' } = consume(challenge, code, DEMO_REGISTRATION_CODE);
      passwords.set(phone, password);
      writeSessionCookie(phone);
    },
    async registerConfirmed({ phone, password }) {
      await respond();
      if (passwords.has(phone)) throw new AppError('conflict', 'account-exists');
      passwords.set(phone, password);
      writeSessionCookie(phone);
    },
    async startRecovery(phone) {
      await respond();
      return issue(phone);
    },
    async verifyRecovery(challenge, code) {
      await respond();
      const { phone } = consume(challenge, code, DEMO_RECOVERY_CODE);
      grant = { token: crypto.randomUUID(), phone };
      return { token: grant.token };
    },
    async resetPassword({ token }, password) {
      await respond();
      if (grant?.token !== token) throw new AppError('validation', 'code-expired');
      if (passwords.has(grant.phone)) passwords.set(grant.phone, password);
      grant = null;
    },
    async signOut() {
      document.cookie = `${DEMO_ACCOUNT_COOKIE}=; path=/; max-age=0; samesite=lax`;
    },
  };
}
