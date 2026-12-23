import { IS_DEMO } from '@/shared/config/env';
import type { ProfileRepository } from '../domain/profile';
import { demoProfileRepository } from './demo-profile-repository';
import { httpProfileRepository } from './http-profile-repository';

export const profileRepository: ProfileRepository = IS_DEMO ? demoProfileRepository : httpProfileRepository;
