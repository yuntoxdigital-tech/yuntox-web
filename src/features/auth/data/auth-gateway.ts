import { IS_DEMO } from '@/shared/config/env';
import type { AuthGateway } from '../domain/types';
import { createDemoAuthGateway } from './demo-auth-gateway';
import { httpAuthGateway } from './http-auth-gateway';

export const authGateway: AuthGateway = IS_DEMO ? createDemoAuthGateway() : httpAuthGateway;
