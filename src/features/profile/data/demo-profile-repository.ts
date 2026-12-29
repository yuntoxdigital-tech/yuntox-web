import { AppError } from '@/shared/http/app-error';
import { currentDemoAccount } from '@/shared/http/demo-account';
import { profileSchema, type ProfileRepository } from '../domain/profile';

const key = () => `yuntox.profile.${currentDemoAccount()}`;

/** Kept for the browser tab only, because people may type personal data despite the notice. */
export const demoProfileRepository: ProfileRepository = {
  async load() {
    const mine = key();
    try {
      const stored = sessionStorage.getItem(mine);
      // Fields that no longer exist, such as an old acceptance, are left out by the schema.
      return stored ? profileSchema.parse(JSON.parse(stored)) : null;
    } catch {
      throw new AppError('storage');
    }
  },
  async save(profile) {
    const mine = key();
    try {
      sessionStorage.setItem(mine, JSON.stringify(profile));
      return profile;
    } catch {
      throw new AppError('storage');
    }
  },
};
