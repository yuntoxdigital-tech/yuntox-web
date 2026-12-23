import 'server-only';
import type { DigidConfig } from './config';
import { toCoordinates, type SignaturePlacement } from './coordinates';
import {
  acknowledgedSchema,
  companySchema,
  createdDocumentSchema,
  documentSchema,
  savedSignatorySchema,
  type DigidDocument,
} from './schemas';
import { toSignatoryName } from './signatory-name';
import { createDigidTransport } from './transport';

const HANDWRITTEN_SIGNATURE = 2;

export interface NewSignatory {
  name: string;
  email: string;
}

export interface NewDocument {
  name: string;
  pdf: Blob;
  /** Asks for the official ID, front and back, and a selfie before signing. */
  requiresId: boolean;
}

export interface SigningRequest {
  documentId: number;
  placements: readonly SignaturePlacement[];
  /** Adds the NOM-151 certificate. It is a paid service. */
  isCertified: boolean;
  /** Lets DIGID contact the people. Otherwise YUNTOX shares each signing link. */
  notify: boolean;
}

export function createDigidClient({ clientId, ...connection }: DigidConfig) {
  const { send, request } = createDigidTransport(connection);

  return {
    async checkAccess(): Promise<void> {
      await request(`/api/ws/company/info?IdClient=${clientId}`, companySchema);
    },

    async createSignatory({ name, email }: NewSignatory): Promise<number> {
      const { Data } = await request('/api/ws/signatory/save_signatory', savedSignatorySchema, {
        IdClient: clientId,
        Name: toSignatoryName(name, email),
        Email: email,
        IsRepLegal: false,
        AutoAcceptDocs: false,
      });
      return Data.id;
    },

    async createDocument({ name, pdf, requiresId }: NewDocument): Promise<number> {
      const flag = requiresId ? '1' : '0';
      const form = new FormData();
      form.set('NameDoc', name);
      form.set('IdClient', String(clientId));
      form.set('UseTemplate', '0');
      form.set('FileDoc', pdf, `${name}.pdf`);
      for (const preference of ['pref_IDFront', 'pref_IDBack', 'pref_Selfie', 'pref_UsedIDSelfie']) {
        form.set(preference, flag);
      }
      form.set('pref_GPS', '0');
      return (await request('/api/ws/create_doc', createdDocumentSchema, form)).IdDocumento;
    },

    /** Replaces the previous list. */
    async assignSignatories(documentId: number, signatoryIds: readonly number[]): Promise<void> {
      await request('/api/ws/asignado/add_assigned_doc', acknowledgedSchema, {
        IdClient: clientId,
        IdDocument: documentId,
        // Liveness checks are not supported by DIGID's web signing component.
        signatories: signatoryIds.map((id) => ({ id, kyc: false })),
      });
    },

    async startSigning({ documentId, placements, isCertified, notify }: SigningRequest): Promise<void> {
      await request('/api/sdk/signature/send', acknowledgedSchema, {
        IdDoc: documentId,
        IdClient: clientId,
        FolioPremium: isCertified ? 1 : 0,
        TypeSign: HANDWRITTEN_SIGNATURE,
        SignatureCoordinates: toCoordinates(placements),
        Notify: notify,
      });
    },

    getDocument: (documentId: number): Promise<DigidDocument> =>
      request(`/api/ws/document/info_document?IdClient=${clientId}&IdDocument=${documentId}`, documentSchema),

    /** Sends the signing link by email. */
    async inviteByEmail(documentId: number, signatoryId: number): Promise<void> {
      await request('/api/ws/document/request_sign', acknowledgedSchema, {
        IdClient: clientId,
        IdDocument: documentId,
        IdSign: signatoryId,
        email: true,
        whatsapp: false,
      });
    },

    async cancelDocument(documentId: number): Promise<void> {
      await request('/api/ws/document/cancel', acknowledgedSchema, {
        IdClient: clientId,
        IdDocument: documentId,
      });
    },

    /** ZIP with the signed PDF, XML and certificate. Rejected until everybody signs. */
    async downloadSignedPackage(documentId: number): Promise<Blob> {
      return (await send(`/api/ws/signature/download/${documentId}?IdClient=${clientId}`)).blob();
    },
  };
}
export type DigidClient = ReturnType<typeof createDigidClient>;
