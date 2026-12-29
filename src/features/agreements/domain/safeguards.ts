import { z } from 'zod';
import { DOCUMENT_NAMES } from '@/shared/domain/signing';

export const SAFEGUARD_IDS = [
  'officialId',
  'proofOfAddress',
  'personalReferences',
  'loanContract',
  'promissoryNote',
  'guarantor',
  'pledge',
] as const;
export type SafeguardId = (typeof SAFEGUARD_IDS)[number];

/** An asset is only described in the agreement: no file of it is asked for. */
type SafeguardKind = 'evidence' | 'document' | 'guarantor' | 'asset';

interface Safeguard {
  readonly label: string;
  readonly detail: string;
  readonly tier: 'basic' | 'reinforced';
  readonly kind: SafeguardKind;
}

export const SAFEGUARDS: Readonly<Record<SafeguardId, Safeguard>> = {
  officialId: { label: 'INE o pasaporte', detail: 'Identificación oficial', tier: 'basic', kind: 'evidence' },
  proofOfAddress: {
    label: 'Comprobante de domicilio',
    detail: 'CFE, agua o telefonía, menor a 3 meses',
    tier: 'basic',
    kind: 'evidence',
  },
  personalReferences: {
    label: 'Referencias personales',
    detail: '2 contactos verificables con teléfono',
    tier: 'basic',
    kind: 'evidence',
  },
  loanContract: {
    label: DOCUMENT_NAMES.loanContract.label,
    detail: 'Firma electrónica al formalizar',
    tier: 'reinforced',
    kind: 'document',
  },
  promissoryNote: {
    label: DOCUMENT_NAMES.promissoryNote.label,
    detail: 'Firma electrónica al formalizar',
    tier: 'reinforced',
    kind: 'document',
  },
  guarantor: {
    label: 'Aval - Obligado solidario',
    detail: 'Un tercero respalda el pago',
    tier: 'reinforced',
    kind: 'guarantor',
  },
  pledge: {
    label: 'Garantía prendaria',
    detail: 'Un bien respalda el pago',
    tier: 'reinforced',
    kind: 'asset',
  },
};

export const isSafeguard = (id: string): id is SafeguardId => Object.hasOwn(SAFEGUARDS, id);

export const isReinforced = (safeguards: readonly SafeguardId[]): boolean =>
  safeguards.some((id) => SAFEGUARDS[id].tier === 'reinforced');

export const ofKind = (safeguards: readonly SafeguardId[], kind: SafeguardKind): SafeguardId[] =>
  safeguards.filter((id) => SAFEGUARDS[id].kind === kind);

const has = (selected: readonly SafeguardId[], ...ids: SafeguardId[]) =>
  ids.some((id) => selected.includes(id));
const needsContract = (selected: readonly SafeguardId[]) => has(selected, 'guarantor', 'pledge');
const needsIdentity = (selected: readonly SafeguardId[]) =>
  has(selected, 'loanContract', 'promissoryNote') || needsContract(selected);

/** Why a safeguard is marked by another one, or null when the person can remove it. */
export function requiredNote(id: SafeguardId, selected: readonly SafeguardId[]): string | null {
  if (id === 'loanContract' && needsContract(selected)) return 'Requerido para el aval y la garantía';
  if ((id === 'officialId' || id === 'proofOfAddress') && needsIdentity(selected))
    return 'Requerido para el contrato y el pagaré';
  return null;
}

/** The chosen safeguards plus the ones they depend on, in a fixed order. */
export const withRequired = (selected: readonly SafeguardId[]): SafeguardId[] =>
  SAFEGUARD_IDS.filter((id) => selected.includes(id) || requiredNote(id, selected) !== null);

const POINTS: Readonly<Record<SafeguardId, number>> = {
  officialId: 1,
  proofOfAddress: 1,
  personalReferences: 1,
  loanContract: 1,
  promissoryNote: 2,
  guarantor: 1,
  pledge: 1,
};

/** One more than the maximum of points: no safeguard guarantees everything. */
export const METER_SEGMENTS = 9;

export interface Protection {
  points: number;
  label: 'Acuerdo de confianza' | 'Protección Básica' | 'Protección Alta' | 'Protección Máxima';
  /** Color of the meter. The label says the same without it. */
  level: 'low' | 'medium' | 'high';
}

/** From the highest, the points from which each name and color apply. */
const LABELS: readonly [number, Protection['label']][] = [
  [7, 'Protección Máxima'],
  [4, 'Protección Alta'],
  [1, 'Protección Básica'],
  [0, 'Acuerdo de confianza'],
];
const LEVELS: readonly [number, Protection['level']][] = [
  [6, 'high'],
  [3, 'medium'],
  [0, 'low'],
];
const from = <Value>(steps: readonly [number, Value][], points: number): Value =>
  // Every list ends at zero, so there is always a step.
  (steps.find(([minimum]) => points >= minimum) as [number, Value])[1];

export function protectionOf(selected: readonly SafeguardId[]): Protection {
  const points = selected.reduce((total, id) => total + POINTS[id], 0);
  return { points, label: from(LABELS, points), level: from(LEVELS, points) };
}

/** People paste it with spaces, hyphens or the country code. Ten digits are saved. */
export const whatsappSchema = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, '').replace(/^\+52/, ''))
  .pipe(z.string().regex(/^\d{10}$/, 'Escribe los 10 dígitos de su WhatsApp.'));

export const guarantorContactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Escribe el nombre completo del aval.')
    .max(80, 'Usa hasta 80 caracteres.')
    .regex(/\p{L}/u, 'Escribe el nombre completo del aval.'),
  whatsapp: whatsappSchema,
  email: z.email('Escribe un correo válido.').max(254, 'Usa hasta 254 caracteres.'),
});
export type GuarantorContact = z.infer<typeof guarantorContactSchema>;

const MAX_PLEDGE_CENTS = 99_999_999_999;

export const pledgeSchema = z.object({
  description: z.string().trim().min(3, 'Describe el bien.').max(200, 'Usa hasta 200 caracteres.'),
  valueCents: z
    .number()
    .int()
    .positive('Escribe su valor aproximado.')
    .max(MAX_PLEDGE_CENTS, 'El valor máximo es $999,999,999.99.'),
});
