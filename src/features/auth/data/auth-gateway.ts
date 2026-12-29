import type { AuthGateway } from '../domain/types';
import { createDemoAuthGateway } from './demo-auth-gateway';
import { httpAuthGateway } from './http-auth-gateway';

export const authGateway: AuthGateway =
  process.env.NEXT_PUBLIC_API_MODE !== 'http' ? createDemoAuthGateway() : httpAuthGateway;
