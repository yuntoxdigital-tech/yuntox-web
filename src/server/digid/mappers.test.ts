import { expect, it } from 'vitest';
import {
  toAssignSignatoriesRequest,
  toCreateDocumentRequest,
  toFormData,
  toSaveSignatoryRequest,
  toSendToSignRequest,
} from './request-mapper';
import { toSigningDocument } from './response-mapper';
import { createdDocumentResponseSchema, documentResponseSchema } from './responses';

/** Every body is compared whole: one more or one less field is a change in the contract. */
it('builds the bodies DIGID documents', () => {
  expect(toSaveSignatoryRequest(7, { name: 'Ana', email: 'ana@example.com' })).toEqual({
    IdClient: 7,
    Name: expect.stringMatching(/^Ana [0-9a-f]{8}$/) as string,
    Email: 'ana@example.com',
    IsRepLegal: false,
    AutoAcceptDocs: false,
  });
  expect(toAssignSignatoriesRequest(7, 5, [1, 2])).toEqual({
    IdClient: 7,
    IdDocument: 5,
    signatories: [
      { id: 1, kyc: false },
      { id: 2, kyc: false },
    ],
  });
  const placement = { signatoryId: 1, signatoryName: 'Ana', page: 2, pageWidth: 595, pageHeight: 842 };
  const { SignatureCoordinates, ...order } = toSendToSignRequest(7, {
    documentId: 5,
    placements: [{ ...placement, left: 40, top: 142 }],
    isCertified: true,
    notify: false,
  });
  expect(order).toEqual({ IdDoc: 5, IdClient: 7, FolioPremium: 1, TypeSign: 2, Notify: false });
  expect(JSON.parse(SignatureCoordinates)).toEqual([
    {
      x: 40,
      y: 984,
      firmante: 1,
      nombre: 'Ana',
      pagina: 2,
      altoPagina: 842,
      AnchoPagina: 595,
      xDoc: 40,
      ydoc: 142,
      position: 0,
    },
  ]);
});

it('sends the document as a form with numeric flags', async () => {
  const pdf = new Blob(['%PDF-'], { type: 'application/pdf' });
  const form = toFormData(toCreateDocumentRequest(7, { name: 'Acuerdo', pdf, requiresId: true }));
  const { FileDoc, ...fields } = Object.fromEntries(form);
  expect(fields).toEqual({
    NameDoc: 'Acuerdo',
    IdClient: '7',
    UseTemplate: '0',
    pref_IDFront: '1',
    pref_IDBack: '1',
    pref_Selfie: '1',
    pref_GPS: '0',
    pref_UsedIDSelfie: '1',
  });
  expect(FileDoc).toMatchObject({ name: 'Acuerdo.pdf', type: 'application/pdf' });
});

it('accepts the document number where the documentation and the sandbox put it', () => {
  const created = { IdDocumento: 17388, UrlDocumento: 'https://digid.test/17388' };
  expect(createdDocumentResponseSchema.parse({ Success: true, ...created })).toEqual(created);
  expect(createdDocumentResponseSchema.parse({ Success: true, Data: created })).toEqual(created);
});

/** Example of section 8 of the documentation. */
const DOCUMENTED = {
  success: true,
  message: 'Datos obtenidos correctamente',
  document: {
    id: 38114,
    name: 'TEST_doc',
    file: 'TEST_doc1234.pdf',
    created: '2026-05-12 12:07:04',
    premium: 0,
    signature_type: 'autógrafa',
    status: 'Completado',
  },
  signatories: [
    {
      id: 4419,
      name: 'Juan Carlos García López',
      attempt_kyc: 0,
      url_sign: 'https://digidmexico.com.mx/firma_autografa/token',
      status: 3,
      signature: {
        fecha: '2026-05-12 12:09:31',
        ipequipo: '203.0.113.45',
        dispositivo: 'iOS/iPhone/26.5.2 (SDK)',
        gps: 'Latitude: 19.432608 Longitude: -99.133209',
      },
    },
  ],
};

it('reads the documented example, leaving address, device and location behind', () => {
  expect(toSigningDocument(documentResponseSchema.parse(DOCUMENTED))).toEqual({
    id: 38114,
    status: 'completed',
    signatories: [
      {
        id: 4419,
        name: 'Juan Carlos García López',
        signUrl: 'https://digidmexico.com.mx/firma_autografa/token',
        hasSigned: true,
      },
    ],
  });
});

it.each([
  ['En proceso de firma', 'pending'],
  ['Cancelado', 'cancelled'],
  ['Eliminado', 'cancelled'],
  ['Algo nuevo', 'pending'],
])('translates the status %s', (status, expected) => {
  const document = { ...DOCUMENTED.document, status };
  expect(toSigningDocument({ document, signatories: [] }).status).toBe(expected);
});

it('ignores a change in a field nobody uses', () => {
  const [person] = DOCUMENTED.signatories;
  const changed = {
    document: { ...DOCUMENTED.document, premium: '0', created: 1 },
    signatories: [{ ...person, attempt_kyc: '0', signature: 'ok' }],
  };
  expect(toSigningDocument(documentResponseSchema.parse(changed)).signatories[0]?.hasSigned).toBe(true);
});
