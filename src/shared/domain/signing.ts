import { z } from 'zod';
import { loanTermsSchema } from './loan';

/** The order matters: a signing reference keeps one signatory per position. */
export const SIGNING_PARTIES = ['creator', 'counterparty', 'guarantor'] as const;
export type SigningParty = (typeof SIGNING_PARTIES)[number];

const partySchema = z.enum(SIGNING_PARTIES);

/** In the order they are signed. */
export const SIGNABLE_DOCUMENTS = ['loanContract', 'promissoryNote'] as const;
export type SignableDocument = (typeof SIGNABLE_DOCUMENTS)[number];

export const DOCUMENT_NAMES: Readonly<Record<SignableDocument, { label: string; shortName: string }>> = {
  loanContract: { label: 'Contrato de mutuo con interés', shortName: 'contrato' },
  promissoryNote: { label: 'Pagaré mercantil digital', shortName: 'pagaré' },
};

export const documentSchema = z.enum(SIGNABLE_DOCUMENTS);

const signerSchema = z.object({
  party: partySchema,
  name: z.string().trim().min(2, 'Escribe el nombre completo.').max(80, 'Usa hasta 80 caracteres.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120, 'Usa hasta 120 caracteres.')
    .pipe(z.email('Escribe un correo válido.')),
});

/** Creator and counterparty, plus an optional guarantor, always in that order. */
export const signersSchema = z
  .array(signerSchema)
  .min(2)
  .max(SIGNING_PARTIES.length)
  .superRefine((signers, context) => {
    signers.forEach(({ party, email }, index) => {
      if (party !== SIGNING_PARTIES[index]) {
        context.addIssue({ code: 'custom', path: [index, 'party'], message: 'Unexpected order.' });
      }
      if (signers.findIndex((other) => other.email === email) !== index) {
        context.addIssue({
          code: 'custom',
          path: [index, 'email'],
          message: 'Cada persona necesita su propio correo.',
        });
      }
    });
  });

export const signingRequestSchema = z.object({
  folio: z.string().regex(/^[A-Z0-9-]{1,40}$/),
  /** Which side of the loan the first signer takes. The counterparty takes the other one. */
  creatorRole: z.enum(['lender', 'borrower']),
  terms: loanTermsSchema,
  signers: signersSchema,
  documents: z
    .array(documentSchema)
    .min(1)
    .refine((documents) => new Set(documents).size === documents.length, 'Repeated document.'),
});
export type SigningRequest = z.infer<typeof signingRequestSchema>;

export const invitationSchema = z.object({ party: partySchema });

const statusSchema = z.enum(['pending', 'completed', 'cancelled']);

export const signingSessionSchema = z.object({
  /** Opaque and signed by the server. It gives access to these documents only. */
  reference: z.string(),
  /** Completed once every document is. Cancelled as soon as one is. */
  status: statusSchema,
  documents: z
    .array(
      z.object({
        type: documentSchema,
        status: statusSchema,
        signers: z.array(
          z.object({
            party: partySchema,
            name: z.string(),
            /** Only for the person who asks. */
            signUrl: z.url({ protocol: /^https?$/ }).optional(),
            hasSigned: z.boolean(),
            /** When the signing provider says it was signed. */
            signedAt: z.iso.datetime().optional(),
          }),
        ),
      }),
    )
    .min(1),
});
export type SigningSession = z.infer<typeof signingSessionSchema>;
export type SessionDocument = SigningSession['documents'][number];
export type SessionSigner = SessionDocument['signers'][number];

export interface SessionPerson {
  party: SigningParty;
  name: string;
  /** Signed every document. */
  hasSigned: boolean;
  missing: SignableDocument[];
  /** The last of its signatures, only when the date of all of them is known. */
  signedAt?: string;
}

/** Each person across the documents: it counts as signed once it signed all of them. */
export const peopleOf = ({ documents }: SigningSession): SessionPerson[] =>
  (documents[0]?.signers ?? []).map(({ party, name }) => {
    const own = documents.map(({ type, signers }) => ({
      type,
      signer: signers.find((signer) => signer.party === party),
    }));
    const missing = own.filter(({ signer }) => !signer?.hasSigned).map(({ type }) => type);
    const dates = own.flatMap(({ signer }) => signer?.signedAt ?? []).sort();
    const last = missing.length === 0 && dates.length === own.length ? dates.at(-1) : undefined;
    return { party, name, hasSigned: missing.length === 0, missing, ...(last ? { signedAt: last } : {}) };
  });
