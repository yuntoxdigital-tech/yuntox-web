'use client';

import { ArrowRight } from 'lucide-react';
import { notifyError } from '@/shared/ui/notify-error';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AGREEMENT_MESSAGES } from '@/features/agreements/components/agreement-messages';
import { CounterpartyField } from '@/features/agreements/components/counterparty-field';
import { StepProgress } from '@/features/agreements/components/step-progress';
import { warnTotalChange } from '@/features/agreements/components/warn-total-change';
import { useCreateAgreement } from '@/features/agreements/data/agreement-queries';
import { toCreatorRole } from '@/features/agreements/domain/rules';
import { withRequired } from '@/features/agreements/domain/safeguards';
import type { CreatorRole } from '@/features/agreements/domain/types';
import { LoanCalculator } from '@/features/simulator/components/loan-calculator';
import {
  clearLoanDraft,
  forgetOutdatedLoanDraft,
  hasOutdatedLoanDraft,
} from '@/features/simulator/data/loan-draft';
import { ROUTES } from '@/shared/config/routes';
import type { LoanQuote } from '@/shared/domain/loan';
import { businessDate, type IsoDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { forgetNewAgreement } from './new-agreement-memory';
import { useCounterparty } from './use-counterparty';
import { useNewAgreementDraft } from './use-new-agreement-draft';

export interface NewAgreementProps {
  today: IsoDate;
  /** Named in the address, which wins over what is remembered. */
  requestedRole: CreatorRole | null;
  isQuick: boolean;
  hasSimulation: boolean;
  /** The conditions of a closed proposal, with dates proposed again. */
  isReused?: boolean;
}

const ROLE_OPTIONS: Record<CreatorRole, string> = {
  lender: 'Voy a prestar',
  borrower: 'Voy a pedir prestado',
};

const ROLE_TITLES: Record<CreatorRole, string> = {
  lender: 'Crear acuerdo — Prestar dinero',
  borrower: 'Crear acuerdo — Pedir prestado',
};

/** Left on the history entry of a form that was already saved, so going back does not save it again. */
const savedFolioOf = (state: unknown): string | null =>
  typeof state === 'object' && state !== null && 'yuntoxFolio' in state ? String(state.yuntoxFolio) : null;

export function NewAgreementForm({
  today,
  requestedRole,
  isQuick,
  hasSimulation,
  isReused,
}: NewAgreementProps) {
  const router = useRouter();
  const createAgreement = useCreateAgreement();
  const [savedFolio] = useState(() => savedFolioOf(window.history.state));
  useEffect(() => {
    if (savedFolio) router.replace(ROUTES.edit(savedFolio));
  }, [savedFolio, router]);

  const { draft, role, counterpartyName, formMemory, chooseRole, writeName } = useNewAgreementDraft(
    requestedRole,
    hasSimulation,
  );
  const counterparty = useCounterparty(counterpartyName, { value: counterpartyName, write: writeName });

  // Kept for this visit and forgotten, so it is explained only once.
  const [hadOutdatedDraft] = useState(() => hasSimulation && hasOutdatedLoanDraft());
  useEffect(() => {
    if (hadOutdatedDraft) forgetOutdatedLoanDraft();
  }, [hadOutdatedDraft]);

  if (savedFolio) return null;

  const create = (quote: LoanQuote) => {
    if (!counterparty.check()) return;
    createAgreement.mutate(
      {
        role,
        counterpartyName: counterparty.name,
        quote,
        safeguards: isQuick ? withRequired(['promissoryNote']) : [],
      },
      {
        onSuccess: ({ folio, quote: saved }) => {
          warnTotalChange(quote, saved);
          clearLoanDraft();
          forgetNewAgreement();
          window.history.replaceState({ ...window.history.state, yuntoxFolio: folio }, '');
          router.push(ROUTES.protection(folio));
        },
        onError: (error) => notifyError(error, AGREEMENT_MESSAGES),
      },
    );
  };

  return (
    <>
      <StepProgress step="Condiciones" />
      <PageHeader
        title={isQuick ? 'Crea un pagaré digital' : ROLE_TITLES[role]}
        description="Define las condiciones y calcula los pagos. Nada se comparte hasta que lo decidas."
      />
      <div className="space-y-6">
        <ChoiceGroup
          legend="¿Qué quieres hacer?"
          name="role"
          options={ROLE_OPTIONS}
          selected={role}
          onChange={(event) => chooseRole(toCreatorRole(event.target.value))}
        />
        {isReused && draft ? (
          <Notice>Usamos las condiciones anteriores y propusimos fechas nuevas desde hoy. Revísalas.</Notice>
        ) : null}
        {hasSimulation && !draft ? (
          <Notice tone="warning">
            {hadOutdatedDraft
              ? 'Tu cálculo se hizo con una versión anterior, que leía la tasa como mensual. Captúralo de nuevo.'
              : 'No encontramos los datos de tu simulación. Revisa las condiciones antes de continuar.'}
          </Notice>
        ) : null}
        <LoanCalculator
          today={today}
          initialTerms={draft}
          memory={formMemory}
          perspective={role}
          totalView={role === 'borrower' ? 'interest' : 'total'}
          extras={{
            minFirstPayment: businessDate(),
            calculateLabel: 'Calcular desglose',
            nameHint: 'Si lo dejas vacío, se guarda como «Préstamo personal».',
            onAttempt: counterparty.require,
            leading: <CounterpartyField role={role} {...counterparty.fieldProps} />,
          }}
          isExportSecondary
          renderActions={(quote) => (
            <Button
              fullWidth
              trailingIcon={ArrowRight}
              // Stays busy until the next step opens, so a second click cannot create another agreement.
              isLoading={createAgreement.isPending || createAgreement.isSuccess}
              onClick={() => create(quote)}
            >
              Continuar al paso 2
            </Button>
          )}
        />
      </div>
    </>
  );
}
