import 'server-only';
import type { z } from 'zod';
import type { DigidConfig } from './config';
import {
  acknowledgedSchema,
  companySchema,
  createdDocumentSchema,
  documentSchema,
  failureSchema,
  savedSignatorySchema,
  type DigidDocument,
} from './schemas';

const TIMEOUT_MS = 20_000;
const HANDWRITTEN_SIGNATURE = 2;

type DigidErrorCode = 'rejected' | 'unavailable' | 'invalid-response' | 'signatory-name-taken';

export class DigidError extends Error {
  constructor(
    readonly code: DigidErrorCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'DigidError';
  }
}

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

/** Where a person signs, in points from the top left corner of the page. */
export interface SignaturePlacement {
  signatoryId: number;
  signatoryName: string;
  page: number;
  pageWidth: number;
  pageHeight: number;
  left: number;
  top: number;
}

export interface SigningRequest {
  documentId: number;
  placements: readonly SignaturePlacement[];
  /** Adds the NOM-151 certificate. It is a paid service. */
  isCertified: boolean;
  /** Lets DIGID contact the people. Otherwise YUNTOX shares each signing link. */
  notify: boolean;
}

/** DIGID expects these names, with this inconsistent casing, inside a string. */
const toCoordinates = (placements: readonly SignaturePlacement[]): string =>
  JSON.stringify(
    placements.map((placement, position) => ({
      x: placement.left,
      y: placement.top,
      firmante: placement.signatoryId,
      nombre: placement.signatoryName,
      pagina: placement.page,
      altoPagina: placement.pageHeight,
      AnchoPagina: placement.pageWidth,
      xDoc: placement.left,
      ydoc: placement.top,
      position,
    })),
  );

export function createDigidClient({ baseUrl, clientId, token }: DigidConfig) {
  async function send(path: string, body?: FormData | object): Promise<Response> {
    const isForm = body instanceof FormData;
    const headers = new Headers({ Accept: 'application/json', Authorization: `Bearer ${token}` });
    if (body && !isForm) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      response = await fetch(new URL(path, baseUrl), {
        method: body ? 'POST' : 'GET',
        headers,
        ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new DigidError('unavailable', error instanceof Error ? error.name : 'unknown');
    }
    if (response.ok) return response;
    const failure = failureSchema.safeParse(await response.json().catch(() => null));
    throw new DigidError(
      response.status >= 500 ? 'unavailable' : 'rejected',
      `${response.status} ${failure.data ?? ''}`.trim(),
    );
  }

  async function request<Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    body?: FormData | object,
  ): Promise<z.output<Schema>> {
    const response = await send(path, body);
    const result = schema.safeParse(await response.json().catch(() => null));
    if (!result.success) throw new DigidError('invalid-response', path.split('?')[0] ?? path);
    return result.data;
  }

  return {
    async checkAccess(): Promise<void> {
      await request(`/api/ws/company/info?IdClient=${clientId}`, companySchema);
    },

    /**
     * DIGID identifies people by name alone: for a repeated name it returns the first person and ignores the
     * new email. That would invite a stranger to sign, so it is an error here. Store the id of each person.
     */
    async createSignatory({ name, email }: NewSignatory): Promise<number> {
      const { Data } = await request('/api/ws/signatory/save_signatory', savedSignatorySchema, {
        IdClient: clientId,
        Name: name,
        Email: email,
        IsRepLegal: false,
        AutoAcceptDocs: false,
      });
      if (Data.newSignatory === false) throw new DigidError('signatory-name-taken', String(Data.id));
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
