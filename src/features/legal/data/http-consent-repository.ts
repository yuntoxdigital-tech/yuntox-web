import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import { consentRecordSchema, LEGAL_DOCUMENTS, type ConsentRepository } from '@/shared/domain/consent';

const recordsSchema = z.array(consentRecordSchema);

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
export const httpConsentRepository: ConsentRepository = {
  load: (signal) => apiRequest('/consents', { schema: recordsSchema, ...(signal ? { signal } : {}) }),
  accept: (documents) =>
    apiRequest('/consents', {
      method: 'POST',
      body: {
        documents: documents.map((document) => ({ document, version: LEGAL_DOCUMENTS[document].version })),
      },
      schema: recordsSchema,
    }),
  revoke: (document) => apiRequest(`/consents/${document}/revoke`, { method: 'POST', schema: recordsSchema }),
};
