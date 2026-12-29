import { currentDemoAccount } from '@/shared/http/demo-account';
import type { ShareLinkRepository } from '../domain/share-link-repository';
import { createDemoShareLinkRepository } from './demo-share-link-repository';
import { httpShareLinkRepository } from './http-share-link-repository';

export const shareLinkRepository: ShareLinkRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http'
    ? createDemoShareLinkRepository(() => window.localStorage, currentDemoAccount)
    : httpShareLinkRepository;
