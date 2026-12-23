import type { Metadata } from 'next';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Solicitud de empleo' };

const EmploymentPage = () => (
  <>
    <PageHeader title="Solicitud de empleo" />
    <EmptyState
      title="Estamos preparando este formato"
      description="Todavía no se puede llenar. Mientras tanto puedes crear acuerdos de préstamo."
      action={<ButtonLink href={ROUTES.documents}>Ver documentos</ButtonLink>}
    />
  </>
);

export default EmploymentPage;
