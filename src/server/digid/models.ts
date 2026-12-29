/** What the rest of the server knows about signing. DIGID's own names stay in `requests.ts` and `responses.ts`. */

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

export interface SigningOrder {
  documentId: number;
  placements: readonly SignaturePlacement[];
  /** Adds the NOM-151 certificate. It is a paid service. */
  isCertified: boolean;
  /** Lets DIGID contact the people. Otherwise YUNTOX shares each signing link. */
  notify: boolean;
}

export type DocumentStatus = 'pending' | 'completed' | 'cancelled';

export interface DocumentSignatory {
  id: number;
  name: string;
  /** Personal and secret: whoever opens it can sign. */
  signUrl: string;
  hasSigned: boolean;
  /** Missing when DIGID gives no date that can be read. */
  signedAt?: string;
}

export interface SigningDocument {
  id: number;
  status: DocumentStatus;
  signatories: DocumentSignatory[];
}
