import 'server-only';
import type { DigidConfig } from './config';
import { DigidError } from './error';
import type { NewDocument, NewSignatory, SigningDocument, SigningOrder } from './models';
import {
  toAssignSignatoriesRequest,
  toCreateDocumentRequest,
  toFormData,
  toSaveSignatoryRequest,
  toSendToSignRequest,
} from './request-mapper';
import type { CancelDocumentRequest, RequestSignatureRequest } from './requests';
import { toSigningDocument } from './response-mapper';
import {
  acknowledgedResponseSchema,
  companyResponseSchema,
  createdDocumentResponseSchema,
  documentResponseSchema,
  savedSignatoryResponseSchema,
} from './responses';
import { createDigidTransport } from './transport';

const ZIP_SIGNATURE = 'PK';

/** One method per service. Bodies and answers are translated by the mappers. */
export function createDigidClient({ clientId, ...connection }: DigidConfig, deadline?: AbortSignal) {
  const { send, request } = createDigidTransport(connection, deadline);

  return {
    async checkAccess(): Promise<void> {
      await request(`/api/ws/company/info?IdClient=${clientId}`, companyResponseSchema);
    },

    async createSignatory(signatory: NewSignatory): Promise<number> {
      const body = toSaveSignatoryRequest(clientId, signatory);
      const { Data } = await request('/api/ws/signatory/save_signatory', savedSignatoryResponseSchema, body);
      return Data.id;
    },

    async createDocument(document: NewDocument): Promise<number> {
      const body = toFormData(toCreateDocumentRequest(clientId, document));
      return (await request('/api/ws/create_doc', createdDocumentResponseSchema, body)).IdDocumento;
    },

    /** Replaces the previous list. */
    async assignSignatories(documentId: number, signatoryIds: readonly number[]): Promise<void> {
      const body = toAssignSignatoriesRequest(clientId, documentId, signatoryIds);
      await request('/api/ws/asignado/add_assigned_doc', acknowledgedResponseSchema, body);
    },

    async startSigning(order: SigningOrder): Promise<void> {
      const body = toSendToSignRequest(clientId, order);
      await request('/api/sdk/signature/send', acknowledgedResponseSchema, body);
    },

    async getDocument(documentId: number): Promise<SigningDocument> {
      const path = `/api/ws/document/info_document?IdClient=${clientId}&IdDocument=${documentId}`;
      return toSigningDocument(await request(path, documentResponseSchema));
    },

    /** Sends the signing link by email. */
    async inviteByEmail(documentId: number, signatoryId: number): Promise<void> {
      const body: RequestSignatureRequest = {
        IdClient: clientId,
        IdDocument: documentId,
        IdSign: signatoryId,
        email: true,
        whatsapp: false,
      };
      await request('/api/ws/document/request_sign', acknowledgedResponseSchema, body);
    },

    async cancelDocument(documentId: number): Promise<void> {
      const body: CancelDocumentRequest = { IdClient: clientId, IdDocument: documentId };
      await request('/api/ws/document/cancel', acknowledgedResponseSchema, body);
    },

    /** ZIP with the signed PDF, XML and certificate. Rejected until everybody signs. */
    async downloadSignedPackage(documentId: number): Promise<Blob> {
      const response = await send(`/api/ws/signature/download/${documentId}?IdClient=${clientId}`);
      const file = await response.blob();
      // Some services report a failure inside a 200 answer, which must not be saved as the signed package.
      if ((await file.slice(0, ZIP_SIGNATURE.length).text()) !== ZIP_SIGNATURE) {
        throw new DigidError('invalid-response', 'not a ZIP', { service: 'signature/download' });
      }
      return file;
    },
  };
}
