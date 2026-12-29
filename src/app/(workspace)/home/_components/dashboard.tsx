import { Calculator, FileText, HandCoins, HandHelping } from 'lucide-react';
import { OutdatedAgreementsNotice } from '@/features/agreements/components/outdated-agreements-notice';
import { ROUTES } from '@/shared/config/routes';
import { ActionCard } from '@/shared/ui/action-card';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { Greeting } from './greeting';
import { QuickAgreement } from './quick-agreement';
import { RecentAgreements } from './recent-agreements';

export const Dashboard = () => (
  <div className="space-y-8">
    <BrowserOnly>
      <Greeting />
    </BrowserOnly>
    <QuickAgreement />
    <BrowserOnly>
      <OutdatedAgreementsNotice />
    </BrowserOnly>
    <section>
      <h2 className="mb-4 text-lg font-extrabold text-navy">¿Qué quieres hacer hoy?</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ActionCard
          href={ROUTES.newAgreement({ role: 'lender' })}
          icon={HandCoins}
          title="Prestar dinero"
          description="Establece las condiciones de tu préstamo."
        />
        <ActionCard
          href={ROUTES.newAgreement({ role: 'borrower' })}
          icon={HandHelping}
          title="Pedir dinero"
          description="Prepara tu solicitud y compártela."
        />
        <ActionCard
          href={ROUTES.simulator}
          icon={Calculator}
          title="Simular un préstamo"
          description="Calcula cuotas, intereses y fechas de pago."
        />
        <ActionCard
          href={ROUTES.documents}
          icon={FileText}
          title="Ver documentos"
          description="Conoce los contratos y pagarés que puedes crear."
        />
      </div>
    </section>
    <BrowserOnly>
      <RecentAgreements />
    </BrowserOnly>
  </div>
);
