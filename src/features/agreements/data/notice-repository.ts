import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import { currentDemoAccount } from '@/shared/http/demo-account';
import { NOTICE_KINDS, type Notice } from '../domain/notices';
import { isSafeguard } from '../domain/safeguards';
import type { NoticeRepository } from '../domain/notice-repository';
import { createDemoNoticeRepository } from './demo-notice-repository';
import { agreementRepository } from './agreement-repository';

const noticeSchema = z.object({
  id: z.string(),
  // A kind added later by the API is left out instead of taking the whole list down.
  kind: z.string(),
  folio: z.string(),
  at: z.iso.datetime({ offset: true }),
  isRead: z.boolean(),
  name: z.string(),
  noun: z.enum(['propuesta', 'solicitud']),
  otherRole: z.enum(['lender', 'borrower']),
  detail: z.string().nullish(),
  // A document added later by the API is told without its name.
  document: z
    .string()
    .nullish()
    .transform((id) => (id && isSafeguard(id) ? id : undefined)),
  amountCents: z.number().int().positive().nullish(),
});

type Received = z.infer<typeof noticeSchema>;

const isKnown = (notice: Received): notice is Received & { kind: Notice['kind'] } =>
  NOTICE_KINDS.some((kind) => kind === notice.kind);

/** What the API sends as null is absent here. */
const toNotice = ({ detail, amountCents, ...notice }: Received & { kind: Notice['kind'] }): Notice => ({
  ...notice,
  ...(detail ? { detail } : {}),
  ...(amountCents ? { amountCents } : {}),
});

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
export const httpNoticeRepository: NoticeRepository = {
  list: async (signal) =>
    (await apiRequest('/notices', { schema: z.array(noticeSchema), ...(signal ? { signal } : {}) }))
      .filter(isKnown)
      .map(toNotice),
  markRead: async (ids) => {
    await apiRequest('/notices/read', { method: 'POST', body: { ids }, schema: z.unknown() });
  },
};

export const noticeRepository: NoticeRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http'
    ? createDemoNoticeRepository(() => window.localStorage, currentDemoAccount, agreementRepository)
    : httpNoticeRepository;
