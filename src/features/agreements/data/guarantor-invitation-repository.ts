import { currentDemoAccount } from '@/shared/http/demo-account';
import type { GuarantorInvitationRepository } from '../domain/guarantor-invitation';
import { createDemoGuarantorInvitationRepository } from './demo-guarantor-invitation-repository';
import { httpGuarantorInvitationRepository } from './http-guarantor-invitation-repository';

export const guarantorInvitationRepository: GuarantorInvitationRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http'
    ? createDemoGuarantorInvitationRepository(
        () => localStorage,
        () => sessionStorage,
        currentDemoAccount,
      )
    : httpGuarantorInvitationRepository;
