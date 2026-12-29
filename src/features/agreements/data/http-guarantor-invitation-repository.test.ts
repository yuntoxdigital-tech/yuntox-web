import { expect, it, vi } from 'vitest';
import { AppError } from '@/shared/http/app-error';
import { httpGuarantorInvitationRepository } from './http-guarantor-invitation-repository';

const sessionRequest = vi.fn<(path: string, options: { body: { asGuest?: boolean } }) => Promise<unknown>>(
  async (_, { body }) => {
    if (!body.asGuest) throw new AppError('unauthorized');
    return { state: 'open', phoneEnding: '0012' };
  },
);
vi.mock('@/shared/http/api-client', () => ({
  sessionRequest: (...args: Parameters<typeof sessionRequest>) => sessionRequest(...args),
}));

it('opens as a guest when the session cannot be renewed', async () => {
  await expect(httpGuarantorInvitationRepository.resolve('a'.repeat(22))).resolves.toMatchObject({
    state: 'open',
  });
});
