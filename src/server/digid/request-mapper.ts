import 'server-only';
import type { NewDocument, NewSignatory, SignaturePlacement, SigningOrder } from './models';
import type {
  AssignSignatoriesRequest,
  CreateDocumentRequest,
  NumericFlag,
  SaveSignatoryRequest,
  SendToSignRequest,
  SignatureCoordinate,
} from './requests';
import { toSignatoryName } from './signatory-name';

const HANDWRITTEN_SIGNATURE = 2;

const toFlag = (value: boolean): NumericFlag => (value ? 1 : 0);

export const toSaveSignatoryRequest = (
  clientId: number,
  { name, email }: NewSignatory,
): SaveSignatoryRequest => ({
  IdClient: clientId,
  Name: toSignatoryName(name, email),
  Email: email,
  IsRepLegal: false,
  AutoAcceptDocs: false,
});

export const toCreateDocumentRequest = (
  clientId: number,
  { name, pdf, requiresId }: NewDocument,
): CreateDocumentRequest => ({
  NameDoc: name,
  IdClient: clientId,
  UseTemplate: 0,
  FileDoc: new File([pdf], `${name}.pdf`, { type: 'application/pdf' }),
  pref_IDFront: toFlag(requiresId),
  pref_IDBack: toFlag(requiresId),
  pref_Selfie: toFlag(requiresId),
  pref_GPS: 0,
  pref_UsedIDSelfie: toFlag(requiresId),
});

export const toAssignSignatoriesRequest = (
  clientId: number,
  documentId: number,
  signatoryIds: readonly number[],
): AssignSignatoriesRequest => ({
  IdClient: clientId,
  IdDocument: documentId,
  // Liveness checks are not supported by DIGID's web signing component.
  signatories: signatoryIds.map((id) => ({ id, kyc: false })),
});

const toCoordinate = (placement: SignaturePlacement, position: number): SignatureCoordinate => ({
  x: placement.left,
  // Every page of our documents has the same size.
  y: (placement.page - 1) * placement.pageHeight + placement.top,
  firmante: placement.signatoryId,
  nombre: placement.signatoryName,
  pagina: placement.page,
  altoPagina: placement.pageHeight,
  AnchoPagina: placement.pageWidth,
  xDoc: placement.left,
  ydoc: placement.top,
  position,
});

export const toSendToSignRequest = (
  clientId: number,
  { documentId, placements, isCertified, notify }: SigningOrder,
): SendToSignRequest => ({
  IdDoc: documentId,
  IdClient: clientId,
  FolioPremium: toFlag(isCertified),
  TypeSign: HANDWRITTEN_SIGNATURE,
  SignatureCoordinates: JSON.stringify(placements.map(toCoordinate)),
  Notify: notify,
});

export function toFormData(fields: CreateDocumentRequest): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields) as [string, string | number | File][]) {
    form.set(name, value instanceof File ? value : String(value));
  }
  return form;
}
