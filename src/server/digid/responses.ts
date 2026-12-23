import 'server-only';
import { z } from 'zod';

/**
 * Answers of DIGID, checked against its documentation and the sandbox on 2026-12-23. Fields we do not use are
 * read with `unused`, so a change in one of them never stops a signature.
 */
const unused = <Schema extends z.ZodType>(schema: Schema) => schema.nullish().catch(null);

/** 1.1 `GET /api/ws/company/info` */
export const companyResponseSchema = z.object({
  company: z.object({
    id: z.number(),
    razonsocial: unused(z.string()),
    email: unused(z.string()),
    rfc: unused(z.string()),
    telefono: unused(z.string()),
  }),
});

/** 2.1 `POST /api/ws/signatory/save_signatory` */
export const savedSignatoryResponseSchema = z.object({
  Data: z.object({
    id: z.number(),
    /** Ends with the RFC, or with "Sin RFC". */
    name: unused(z.string()),
    /** Not documented. False when somebody with that name already existed. */
    newSignatory: unused(z.boolean()),
  }),
});

const createdDocumentSchema = z.object({
  IdDocumento: z.number(),
  /** Opens without credentials: never send it to a browser. */
  UrlDocumento: unused(z.string()),
});

/** 3 `POST /api/ws/create_doc`. Documented inside `Data`; the sandbox answers without it. */
export const createdDocumentResponseSchema = z.union([
  createdDocumentSchema,
  z.object({ Data: createdDocumentSchema }).transform(({ Data }) => Data),
]);

/** 5, 9, 10.2 and S2: they only confirm. The casing changes between services. */
export const acknowledgedResponseSchema = z.union([
  z.object({ success: z.literal(true) }),
  z.object({ Success: z.literal(true) }),
]);

const signatureSchema = z.object({
  /** `YYYY-MM-DD HH:MM:SS`, without time zone. */
  fecha: unused(z.string()),
  ipequipo: unused(z.string()),
  dispositivo: unused(z.string()),
  gps: unused(z.string()),
});

const signatorySchema = z.object({
  id: z.number(),
  name: z.string(),
  attempt_kyc: unused(z.number()),
  url_sign: z.url({ protocol: /^https?$/ }),
  /** 3 means signed. The others are not documented; the sandbox starts with 1. */
  status: z.number(),
  /** Documented as absent until the person signs; the sandbox sends null. */
  signature: unused(signatureSchema),
});

/** 8 `GET /api/ws/document/info_document` */
export const documentResponseSchema = z.object({
  document: z.object({
    id: z.number(),
    name: unused(z.string()),
    file: unused(z.string()),
    created: unused(z.string()),
    premium: unused(z.number()),
    signature_type: unused(z.string()),
    /** "En proceso de firma", "Completado", "Cancelado" or "Eliminado". */
    status: z.string(),
  }),
  signatories: z.array(signatorySchema),
});
export type DocumentResponse = z.infer<typeof documentResponseSchema>;

const flag = z.boolean().optional().catch(undefined);
const text = z.string().optional().catch(undefined);

/**
 * Any service can fail with one of these names, and some say so in a 200 answer. Each field is read on its own, so
 * an unexpected one never hides the failure.
 */
export const failureResponseSchema = z.object({
  success: flag,
  Success: flag,
  message: text,
  Message: text,
  error: text,
});
export type FailureResponse = z.infer<typeof failureResponseSchema>;
