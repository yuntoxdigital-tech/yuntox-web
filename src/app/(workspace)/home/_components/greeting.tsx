'use client';

import { useAgreements } from '@/features/agreements/data/agreement-queries';
import { isNextInstallmentOverdue, isRunning, nextInstallment } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { useProfile } from '@/features/profile/data/profile-queries';
import { firstNameOf } from '@/features/profile/domain/profile';
import { ROUTES } from '@/shared/config/routes';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { ButtonLink } from '@/shared/ui/button-link';
import { Notice } from '@/shared/ui/notice';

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

export function Greeting() {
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
