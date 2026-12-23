import type { Route } from 'next';
import { ButtonLink } from '@/shared/ui/button-link';
import { AuthHeading } from './auth-heading';

/** Shown when someone reloads or opens an intermediate step directly. */
export const MissingStep = ({ href }: { href: Route }) => (
  <>
    <AuthHeading title="Empecemos de nuevo">
      Por seguridad, este paso no se conserva al recargar la página.
    </AuthHeading>
    <ButtonLink href={href} fullWidth>
      Volver al primer paso
    </ButtonLink>
  </>
);
