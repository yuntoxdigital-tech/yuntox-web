/**
 * Bodies exactly as DIGID documents them, names and casing included.
 * Source: https://docs.digidmexico.com.mx/#/esp, read on 2026-12-23. The number is the section of each service.
 */

/** Some flags only accept the number, not true or false. */
export type NumericFlag = 0 | 1;

/** 2.1 `POST /api/ws/signatory/save_signatory` */
export interface SaveSignatoryRequest {
  IdClient: number;
  Name: string;
  /** Required when there is no `Phone`, which YUNTOX does not send. */
  Email: string;
  IsRepLegal: boolean;
  AutoAcceptDocs: boolean;
}

/** 3 `POST /api/ws/create_doc`, sent as a form. */
export interface CreateDocumentRequest {
  /** Up to 100 characters. */
  NameDoc: string;
  IdClient: number;
  UseTemplate: NumericFlag;
  /** PDF or DOCX. Required without a template. */
  FileDoc: File;
  pref_IDFront: NumericFlag;
  pref_IDBack: NumericFlag;
  pref_Selfie: NumericFlag;
  pref_GPS: NumericFlag;
  /** Prints the identification on the signature page. */
  pref_UsedIDSelfie: NumericFlag;
}

/** 5 `POST /api/ws/asignado/add_assigned_doc` */
export interface AssignSignatoriesRequest {
  IdClient: number;
  IdDocument: number;
  signatories: { id: number; kyc: boolean }[];
}

/** One signature of `SignatureCoordinates`. The ten fields are required. */
export interface SignatureCoordinate {
  x: number;
  /** From the start of the document, adding the previous pages. */
  y: number;
  firmante: number;
  nombre: string;
  /** The first page is 1. */
  pagina: number;
  altoPagina: number;
  AnchoPagina: number;
  /** From the left edge of its page. This one places the signature. */
  xDoc: number;
  /** From the top of its page. This one places the signature. */
  ydoc: number;
  position: number;
}

/** S2 `POST /api/sdk/signature/send` */
export interface SendToSignRequest {
  IdDoc: number;
  IdClient: number;
  /** NOM-151 certificate. */
  FolioPremium: NumericFlag;
  /** 1 electronic, 2 handwritten. */
  TypeSign: 1 | 2;
  /** `SignatureCoordinate[]` as JSON text. An array is rejected. */
  SignatureCoordinates: string;
  Notify: boolean;
}

/** 10.2 `POST /api/ws/document/request_sign` */
export interface RequestSignatureRequest {
  IdClient: number;
  IdDocument: number;
  IdSign: number;
  /** At least one of the two channels must be true. */
  email: boolean;
  whatsapp: boolean;
}

/** 9 `POST /api/ws/document/cancel` */
export interface CancelDocumentRequest {
  IdClient: number;
  IdDocument: number;
}
