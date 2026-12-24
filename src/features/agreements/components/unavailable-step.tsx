import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';

/** Shown when the agreement already moved past the step that was opened. */
export const UnavailableStep = ({ folio }: { folio: string }) => (
  <EmptyState
    isPage
    title="Este paso ya no está disponible"
    description="El acuerdo cambió de estado. Consulta su detalle para ver qué sigue."
    action={<ButtonLink href={ROUTES.agreement(folio)}>Ver acuerdo</ButtonLink>}
  />
);
