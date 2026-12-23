import { z } from 'zod';

/** Shapes observed in the sandbox on 2026-12-23. Where they differ from DIGID's documentation, these are right. */
export const companySchema = z.object({ company: z.object({ id: z.number() }) });

export const savedSignatorySchema = z.object({
  Data: z.object({ id: z.number() }),
});

const documentIdSchema = z.object({ IdDocumento: z.number() });

/** The documentation nests the id under `Data` and the sandbox does not, so both are valid. */
export const createdDocumentSchema = z.union([
  documentIdSchema,
  z.object({ Data: documentIdSchema }).transform(({ Data }) => Data),
]);

export const acknowledgedSchema = z.union([
  z.object({ success: z.literal(true) }),
  z.object({ Success: z.literal(true) }),
]);

const SIGNED = 3;

export const documentSchema = z
  .object({
    document: z.object({ id: z.number(), status: z.string() }),
    signatories: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        url_sign: z.url({ protocol: /^https?$/ }),
        status: z.number(),
        signature: z.object({ fecha: z.string() }).nullish(),
      }),
    ),
  })
  .transform(({ document, signatories }) => ({
    id: document.id,
    /** Seen or documented: "En proceso de firma", "Completado", "Cancelado" and "Eliminado". */
    status: document.status,
    signatories: signatories.map(({ id, name, url_sign, status, signature }) => ({
      id,
      name,
      /** Personal and secret: whoever opens it can sign. */
      signUrl: url_sign,
      hasSigned: status === SIGNED,
      signedAt: signature?.fecha ?? null,
    })),
  }));
export type DigidDocument = z.infer<typeof documentSchema>;

export const failureSchema = z
  .object({ message: z.string(), Message: z.string(), error: z.string() })
  .partial()
  .transform(({ message, Message, error }) => message ?? Message ?? error);
