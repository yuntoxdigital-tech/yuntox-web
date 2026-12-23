import { IS_DEMO } from '@/shared/config/env';
import { DEMO_ACCOUNT_COOKIE } from '@/shared/config/session';
import { readBrowserCookie } from '@/shared/lib/browser-cookie';
import type { AgreementRepository } from '../domain/repository';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { httpAgreementRepository } from './http-agreement-repository';

/** Present in demo mode only. */
export const demoAgreements = IS_DEMO
  ? createDemoAgreementRepository(
      () => window.localStorage,
      () => readBrowserCookie(DEMO_ACCOUNT_COOKIE),
    )
  : null;

export const agreementRepository: AgreementRepository = demoAgreements ?? httpAgreementRepository;
