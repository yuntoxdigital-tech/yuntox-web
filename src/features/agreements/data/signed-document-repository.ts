import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import { signableDocuments } from '../domain/rules';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { agreementPdfBlob, type AgreementDocument } from './agreement-pdf';
import { readStored } from './http-document-repository';

const pathOf = (folio: string) => `/agreements/${encodeURIComponent(folio)}/signed-documents`;
const idSchema = z.enum(['loanContract', 'promissoryNote']);
const listSchema = z.array(z.object({ id: idSchema }));
const addressSchema = z.object({ url: z.url() });

/** Assumed contract: the API answers only to who takes part, with temporary addresses. */
export async function listSignedDocuments(agreement: Agreement): Promise<AgreementDocument[]> {
  const ids =
    process.env.NEXT_PUBLIC_API_MODE !== 'http'
      ? signableDocuments(agreement)
      : (await apiRequest(pathOf(agreement.folio), { schema: listSchema })).map(({ id }) => id);
  return ids.map((id) => ({ id, title: SAFEGUARDS[id].label }));
}

export async function readSignedDocument(agreement: Agreement, document: AgreementDocument): Promise<Blob> {
  // What the demo shows in place of the document that the signing provider would deliver.
  if (process.env.NEXT_PUBLIC_API_MODE !== 'http')
    return agreementPdfBlob(agreement, document, 'COPIA DE DEMOSTRACIÓN SIN VALIDEZ JURÍDICA');
  const { url } = await apiRequest(`${pathOf(agreement.folio)}/${encodeURIComponent(document.id)}`, {
    schema: addressSchema,
  });
  return readStored(url);
}
