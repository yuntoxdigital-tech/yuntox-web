import type { Agreement, AgreementRole } from './types';

type Viewer = Pick<Agreement, 'role' | 'isInitiator'>;

/** The guarantor cannot tell which of the two parties started it. */
export const creatorRole = ({ role, isInitiator }: Viewer): AgreementRole | null => {
  if (role === 'guarantor') return null;
  if (isInitiator) return role;
  return role === 'lender' ? 'borrower' : 'lender';
};

export type Noun = 'propuesta' | 'solicitud';

/** Who asks for a loan shares a request; who offers one, a proposal. Both sides read the same word. */
export const nounOf = (viewer: Viewer): Noun =>
  creatorRole(viewer) === 'borrower' ? 'solicitud' : 'propuesta';

export const titled = (noun: Noun): string => (noun === 'solicitud' ? 'Solicitud' : 'Propuesta');
