import { z } from 'zod';
import { whatsappSchema } from './safeguards';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_REASON_LENGTH = 200;

/** The bytes a file of each accepted type starts with, and the extensions it may carry. */
const FILE_TYPES = [
  { type: 'image/jpeg', extensions: ['jpg', 'jpeg'], signature: [0xff, 0xd8, 0xff] },
  { type: 'image/png', extensions: ['png'], signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: 'application/pdf', extensions: ['pdf'], signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
] as const;
export type FileType = (typeof FILE_TYPES)[number]['type'];

export const ACCEPTED_FILES = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf';
/** Enough bytes for the longest signature. */
export const SIGNATURE_BYTES = 8;

const matches = (head: Uint8Array, signature: readonly number[]) =>
  signature.every((byte, index) => head[index] === byte);

/** The type by its content, whatever the name or the browser say. */
export const sniffType = (head: Uint8Array): FileType | null =>
  FILE_TYPES.find(({ signature }) => matches(head, signature))?.type ?? null;

/** Control and direction characters can make a name read as another one. */
export const cleanName = (name: string): string => name.replace(/[\p{Cc}\p{Bidi_Control}]/gu, '');

/** How a file is saved: what was asked and what its content is. The name it arrived with is never used. */
export const downloadName = (label: string, type: string): string =>
  `${label}.${FILE_TYPES.find((known) => known.type === type)?.extensions[0] ?? 'bin'}`;

/** Why a file cannot be taken, or null. The server has to check the same. */
export function fileError({ name, size }: { name: string; size: number }, head: Uint8Array): string | null {
  if (size === 0) return 'El archivo está vacío. Elige otro.';
  if (size > MAX_FILE_BYTES) return 'El archivo pesa más de 10 MB. Elige uno más ligero.';
  const extension = name.toLowerCase().split('.').at(-1) ?? '';
  const found = FILE_TYPES.find(({ signature }) => matches(head, signature));
  return found && (found.extensions as readonly string[]).includes(extension)
    ? null
    : 'Solo se aceptan archivos JPG, PNG o PDF, con su contenido y su extensión correctos.';
}

export const REFERENCE_RELATIONS = ['Familiar', 'Amistad', 'Trabajo', 'Vecindad', 'Otra'] as const;

export const referenceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Escribe su nombre completo.')
    .max(80, 'Usa hasta 80 caracteres.')
    .regex(/\p{L}/u, 'Escribe su nombre completo.'),
  relation: z.string().trim().min(2, 'Elige la relación.').max(40, 'Usa hasta 40 caracteres.'),
  whatsapp: whatsappSchema,
});
export type PersonalReference = z.infer<typeof referenceSchema>;

export const PARTY_PHONE = 'No puede ser tu número ni el de la otra persona del acuerdo.';

const nationalPhone = (phone: string) => whatsappSchema.safeParse(phone).data;

/** The guarantor is a third party. Only the phones that are known are compared: the API has both. */
export const isPartyPhone = (whatsapp: string, partyPhones: readonly string[]): boolean => {
  const phone = nationalPhone(whatsapp);
  return phone !== undefined && partyPhones.some((party) => nationalPhone(party) === phone);
};

export const REFERENCE_COUNT = 2;

export const referencesSchema = z
  .array(referenceSchema)
  .length(REFERENCE_COUNT)
  .refine(([first, second]) => first?.whatsapp !== second?.whatsapp, {
    message: 'Las dos referencias deben tener números distintos.',
    path: [1, 'whatsapp'],
  });

/** What is known about a delivered file. Its content is never part of the agreement. */
export const documentFileSchema = z.object({
  id: z.string(),
  name: z.string().transform(cleanName),
  type: z.string(),
  size: z.number().int().nonnegative(),
});
export type DocumentFile = z.infer<typeof documentFileSchema>;
