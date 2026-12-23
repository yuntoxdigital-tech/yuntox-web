import { apiRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import { profileSchema, type Profile, type ProfileRepository } from '../domain/profile';

/** Assumed contract until the OpenAPI document is published. */
export const httpProfileRepository: ProfileRepository = {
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
