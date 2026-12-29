import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import type { Agreement } from '../domain/types';

/** The guarantor only reads the detail, and goes back to its list. */
export const GuarantorBack = ({ role }: Pick<Agreement, 'role'>) =>
  role === 'guarantor' ? (
    <ButtonLink href={ROUTES.agreements} variant="ghost" fullWidth>
      Regresar
    </ButtonLink>
  ) : null;
