import type { ProfileRepository } from '../domain/profile';
import { demoProfileRepository } from './demo-profile-repository';
import { httpProfileRepository } from './http-profile-repository';

export const profileRepository: ProfileRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http' ? demoProfileRepository : httpProfileRepository;
