import { BriefcaseBusiness, Handshake, House } from 'lucide-react';
import type { Metadata } from 'next';
import { ROUTES } from '@/shared/config/routes';
import { ActionCard } from '@/shared/ui/action-card';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Documentos' };

const DocumentsPage = () => (
  <>
    <PageHeader
      title="Documentos digitales"
      description="Contratos y pagarés para acuerdos entre personas, con el respaldo que necesites."
    />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ActionCard
        href={ROUTES.newAgreement()}
        icon={Handshake}
        title="Contrato y pagaré para préstamos"
        description="Acuerdos entre personas que se conocen."
        note="Disponible en demostración"
      />
      <ActionCard
        href={ROUTES.employment}
        icon={BriefcaseBusiness}
        title="Solicitud de empleo"
        description="Formato profesional."
        note="Vista previa"
      />
      <ActionCard
        icon={House}
        title="Contrato y pagaré para arrendamientos"
        description="Casas, departamentos y locales."
        note="Próximamente"
      />
    </div>
  </>
);

export default DocumentsPage;
