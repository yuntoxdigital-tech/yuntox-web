import { DEMO_ACCOUNT_COOKIE } from '@/shared/config/session';
import { AppError } from '@/shared/http/app-error';
import { readBrowserCookie } from '@/shared/lib/browser-cookie';
import { profileSchema, type ProfileRepository } from '../domain/profile';

/** Kept for the browser tab only, because people may type personal data despite the notice. */
export const demoProfileRepository: ProfileRepository = {
  async load() {
    try {
      const account = readBrowserCookie(DEMO_ACCOUNT_COOKIE);
      const stored = sessionStorage.getItem(`yuntox.profile.${account}`);
      return stored ? profileSchema.parse(JSON.parse(stored)) : null;
    } catch {
      throw new AppError('storage');
    }
  },
  async save(profile) {
    try {
      const account = readBrowserCookie(DEMO_ACCOUNT_COOKIE);
      sessionStorage.setItem(`yuntox.profile.${account}`, JSON.stringify(profile));
      return profile;
    } catch {
      throw new AppError('storage');
    }
  },
};
