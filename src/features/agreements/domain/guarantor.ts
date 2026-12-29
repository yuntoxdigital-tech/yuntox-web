import type { IsoDate } from '@/shared/lib/dates';
import { createToken } from './share-link';

/** Version of the text the guarantor accepts. Change it when the text changes. */
export const GUARANTOR_TERMS_VERSION = '0.1';

export const DECLINE_REASONS = {
  cannot: 'No puedo asumir la responsabilidad',
  info: 'Necesito más información',
  other: 'Otro motivo',
} as const;
export type DeclineReason = keyof typeof DECLINE_REASONS;

/** A link nobody can guess. Replacing the invitation makes the earlier one useless. */
export const newInvitation = (today: IsoDate) => ({ token: createToken(), sentOn: today });
