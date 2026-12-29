import { currentDemoAccount } from '@/shared/http/demo-account';
import type { ConsentRepository } from '@/shared/domain/consent';
import { createDemoConsentRepository } from './demo-consent-repository';
import { httpConsentRepository } from './http-consent-repository';

export const consentRepository: ConsentRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http'
    ? createDemoConsentRepository(() => window.localStorage, currentDemoAccount)
    : httpConsentRepository;
