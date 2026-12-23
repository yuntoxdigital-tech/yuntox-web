'use client';

import { Calculator, FileText, HandCoins, HandHelping } from 'lucide-react';
import Image from 'next/image';
import { useAgreements } from '@/features/agreements/data/agreement-queries';
import { isNextInstallmentOverdue, isRunning, nextInstallment } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { AgreementListItem } from '@/features/agreements/components/agreement-list-item';
import { useProfile } from '@/features/profile/data/profile-queries';
import { firstNameOf } from '@/features/profile/domain/profile';
import { ROUTES } from '@/shared/config/routes';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { ActionCard } from '@/shared/ui/action-card';
import { ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { QueryState } from '@/shared/ui/query-state';

const RECENT_COUNT = 3;

function summarize(agreements: Agreement[]): string {
  const running = agreements.filter(isRunning);
  const count = running.length === 1 ? '1 acuerdo activo' : `${running.length} acuerdos activos`;
  const [next] = running
    .flatMap((agreement) => {
      const installment = nextInstallment(agreement);
      return installment
        ? { ...installment, isOverdue: isNextInstallmentOverdue(agreement, businessDate()) }
        : [];
    })
    .sort((first, second) => first.date.localeCompare(second.date));
  if (!next) return count;
  const label = next.isOverdue ? 'cuota vencida' : 'próxima cuota';
  return `${count} · ${label}: ${formatMoney(next.paymentCents)} del ${formatDate(next.date)}`;
}

function Greeting() {
  const { data: profile, isSuccess } = useProfile();
  const { data: agreements, isPending } = useAgreements();
  const firstName = firstNameOf(profile);
  const missingSummary = isPending ? 'Cargando tus acuerdos…' : 'No pudimos cargar tus acuerdos.';

  return (
    <>
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          {firstName ? `Hola, ${firstName}` : 'Hola'}
        </h1>
        <p className="mt-2 text-muted">{agreements ? summarize(agreements) : missingSummary}</p>
      </header>
      {isSuccess && !profile?.isComplete ? (
        <div className="space-y-3">
          <Notice tone="warning" title="Tu perfil está pendiente">
            Complétalo para poder formalizar acuerdos.
          </Notice>
          <ButtonLink href={ROUTES.profile} variant="secondary">
            Completar mi perfil
          </ButtonLink>
        </div>
      ) : null}
    </>
  );
}

const QuickAgreement = () => (
  <section className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-card bg-navy p-6 text-white sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8">
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Crea un pagaré digital</h2>
      <p className="mt-2 mb-6 max-w-md leading-relaxed text-violet">
        Documenta tu acuerdo en pocos pasos, con firma electrónica al formalizar.
      </p>
      <ButtonLink href={ROUTES.newAgreement({ quick: true })} variant="accent">
        Nuevo acuerdo rápido
      </ButtonLink>
    </div>
    <div className="hidden rounded-card bg-field p-4 sm:block">
      <Image
        src="/illustrations/promissory-note.svg"
        alt=""
        width={200}
        height={150}
        unoptimized
        loading="eager"
      />
    </div>
  </section>
);

const RecentAgreements = () => (
  <QueryState query={useAgreements()}>
    {(agreements) =>
      agreements.length === 0 ? null : (
        <Card
          title="Acuerdos recientes"
          action={
            <ButtonLink href={ROUTES.agreements} variant="ghost">
              Ver todos
            </ButtonLink>
          }
        >
          <ul className="-mx-5 -mb-5 divide-y divide-line sm:-mx-6 sm:-mb-6">
            {agreements.slice(0, RECENT_COUNT).map((agreement) => (
              <AgreementListItem key={agreement.folio} agreement={agreement} />
            ))}
          </ul>
        </Card>
      )
    }
  </QueryState>
);

export const Dashboard = () => (
  <div className="space-y-8">
    <Greeting />
    <QuickAgreement />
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
          title="Pedir prestado"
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
    <RecentAgreements />
  </div>
);
