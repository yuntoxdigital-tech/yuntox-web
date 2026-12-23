import { IS_DEMO } from '@/shared/config/env';
import { DEMO_ACCOUNT_COOKIE } from '@/shared/config/session';
import { apiRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import { readBrowserCookie } from '@/shared/lib/browser-cookie';
import { profileSchema, type Profile, type ProfileRepository } from '../domain/profile';
import { SAMPLE_PROFILE } from './sample-profile';

const SAMPLE_ACCOUNT = '5500000000';

/** Kept for the browser tab only, because people may type personal data despite the notice. */
const demoProfileRepository: ProfileRepository = {
  async load() {
    const account = readBrowserCookie(DEMO_ACCOUNT_COOKIE);
    try {
      const stored = sessionStorage.getItem(`yuntox.profile.${account}`);
      if (stored) return profileSchema.parse(JSON.parse(stored));
    } catch {
      throw new AppError('storage');
    }
    return account === SAMPLE_ACCOUNT ? { ...SAMPLE_PROFILE, accepted: true, isComplete: true } : null;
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

/** Assumed contract until the OpenAPI document is published. */
const httpProfileRepository: ProfileRepository = {
  async load(signal): Promise<Profile | null> {
    try {
      return await apiRequest('/profile', { schema: profileSchema, ...(signal ? { signal } : {}) });
    } catch (error) {
      if (error instanceof AppError && error.kind === 'notFound') return null;
      throw error;
    }
  },
  save: (profile) => apiRequest('/profile', { method: 'PUT', body: profile, schema: profileSchema }),
};

export const profileRepository: ProfileRepository = IS_DEMO ? demoProfileRepository : httpProfileRepository;
