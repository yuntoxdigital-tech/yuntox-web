import type { Metadata } from 'next';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';

export const metadata: Metadata = { title: 'Página no encontrada' };

const NotFound = () => (
  <main id="content" className="mx-auto max-w-2xl px-4 py-20">
    <EmptyState
      isPage
      title="No encontramos esta página"
      description="El enlace puede estar incompleto o la página cambió de lugar."
      action={<ButtonLink href={ROUTES.landing}>Ir al inicio</ButtonLink>}
    />
  </main>
);

export default NotFound;
