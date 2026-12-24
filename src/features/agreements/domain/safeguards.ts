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

type SafeguardKind = 'evidence' | 'document' | 'guarantor';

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
    label: 'Contrato de mutuo con interés',
    detail: 'Firma electrónica al formalizar',
    tier: 'reinforced',
    kind: 'document',
  },
  promissoryNote: {
    label: 'Pagaré mercantil digital',
    detail: 'Firma electrónica al formalizar',
    tier: 'reinforced',
    kind: 'document',
  },
  guarantor: {
    label: 'Aval solidario',
    detail: 'Un tercero respalda el pago',
    tier: 'reinforced',
    kind: 'guarantor',
  },
  pledge: {
    label: 'Garantía prendaria',
    detail: 'Un bien respalda el pago',
    tier: 'reinforced',
    kind: 'evidence',
  },
};

export const isSafeguard = (id: string): id is SafeguardId => Object.hasOwn(SAFEGUARDS, id);

export const DEFAULT_SAFEGUARDS: readonly SafeguardId[] = ['officialId', 'proofOfAddress'];

export const isReinforced = (safeguards: readonly SafeguardId[]): boolean =>
  safeguards.some((id) => SAFEGUARDS[id].tier === 'reinforced');

export const ofKind = (safeguards: readonly SafeguardId[], kind: SafeguardKind): SafeguardId[] =>
  safeguards.filter((id) => SAFEGUARDS[id].kind === kind);
