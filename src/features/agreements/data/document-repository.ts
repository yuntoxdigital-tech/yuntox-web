import { hasDemoIdentityConsent } from '@/shared/domain/consent';
import { currentDemoAccount } from '@/shared/http/demo-account';
import type { DocumentRepository } from '../domain/document-repository';
import { agreementRepository } from './agreement-repository';
import { indexedDbBlobStore } from './blob-store';
import { createDemoDocumentRepository } from './demo-document-repository';
import { httpDocumentRepository } from './http-document-repository';

export const documentRepository: DocumentRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http'
    ? createDemoDocumentRepository(indexedDbBlobStore, agreementRepository, currentDemoAccount, {
        hasConsent: () => hasDemoIdentityConsent(window.localStorage, currentDemoAccount()),
      })
    : httpDocumentRepository;
