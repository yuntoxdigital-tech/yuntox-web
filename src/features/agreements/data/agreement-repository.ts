import { hasDemoIdentityConsent } from '@/shared/domain/consent';
import { currentDemoAccount } from '@/shared/http/demo-account';
import type { AgreementRepository } from '../domain/repository';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { httpAgreementRepository } from './http-agreement-repository';

export const agreementRepository: AgreementRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http'
    ? createDemoAgreementRepository(
        () => window.localStorage,
        currentDemoAccount,
        () => hasDemoIdentityConsent(window.localStorage, currentDemoAccount()),
      )
    : httpAgreementRepository;
