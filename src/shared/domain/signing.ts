import { z } from 'zod';
import { loanTermsSchema } from './loan';

/** The order matters: a signing reference keeps one signatory per position. */
export const SIGNING_PARTIES = ['creator', 'counterparty', 'guarantor'] as const;
export type SigningParty = (typeof SIGNING_PARTIES)[number];

const partySchema = z.enum(SIGNING_PARTIES);

export const signerSchema = z.object({
  party: partySchema,
  name: z.string().trim().min(2, 'Escribe el nombre completo.').max(80, 'Usa hasta 80 caracteres.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120, 'Usa hasta 120 caracteres.')
    .pipe(z.email('Escribe un correo válido.')),
});
export type Signer = z.infer<typeof signerSchema>;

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
});
export type SigningRequest = z.infer<typeof signingRequestSchema>;

export const invitationSchema = z.object({ party: partySchema });

export const signingSessionSchema = z.object({
  /** Opaque and signed by the server. It gives access to this document only. */
  reference: z.string(),
  status: z.enum(['pending', 'completed', 'cancelled']),
  signers: z.array(
    z.object({
      party: partySchema,
      name: z.string(),
      signUrl: z.url({ protocol: /^https?$/ }),
      hasSigned: z.boolean(),
    }),
  ),
});
export type SigningSession = z.infer<typeof signingSessionSchema>;
export type SessionSigner = SigningSession['signers'][number];
