'use client';

import { notifyError } from '@/shared/ui/notify-error';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AGREEMENT_MESSAGES } from '@/features/agreements/components/agreement-messages';
import { CounterpartyForm } from '@/features/agreements/components/counterparty-form';
import { warnTotalChange } from '@/features/agreements/components/warn-total-change';
import { useCreateAgreement } from '@/features/agreements/data/agreement-queries';
import { DEFAULT_SAFEGUARDS } from '@/features/agreements/domain/safeguards';
import { toCreatorRole } from '@/features/agreements/domain/rules';
import type { CreatorRole } from '@/features/agreements/domain/types';
import { LoanCalculator } from '@/features/simulator/components/loan-calculator';
import { clearLoanDraft, readLoanDraft } from '@/features/simulator/data/loan-draft';
import { ROUTES } from '@/shared/config/routes';
import type { LoanQuote } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { Notice } from '@/shared/ui/notice';

export interface NewAgreementProps {
  today: IsoDate;
  initialRole: CreatorRole;
  isQuick: boolean;
  hasSimulation: boolean;
}

const ROLE_OPTIONS: Record<CreatorRole, string> = {
  lender: 'Voy a prestar',
  borrower: 'Voy a pedir prestado',
};

export function NewAgreementForm({ today, initialRole, isQuick, hasSimulation }: NewAgreementProps) {
  const router = useRouter();
  const createAgreement = useCreateAgreement();
  const [role, setRole] = useState(initialRole);
  const [counterpartyName, setCounterpartyName] = useState('');
  const [draft] = useState(() => (hasSimulation ? readLoanDraft() : null));

  const create = (quote: LoanQuote, name: string) =>
    createAgreement.mutate(
      {
        role,
        counterpartyName: name,
        quote,
        safeguards: isQuick ? [...DEFAULT_SAFEGUARDS, 'promissoryNote'] : [...DEFAULT_SAFEGUARDS],
      },
      {
        onSuccess: ({ folio, quote: saved }) => {
          warnTotalChange(quote, saved);
          clearLoanDraft();
          router.push(ROUTES.protection(folio));
        },
        onError: (error) => notifyError(error, AGREEMENT_MESSAGES),
      },
    );

  return (
    <div className="space-y-6">
      <ChoiceGroup
        legend="¿Qué quieres hacer?"
        name="role"
        options={ROLE_OPTIONS}
        selected={role}
        onChange={(event) => setRole(toCreatorRole(event.target.value))}
      />
      {hasSimulation && !draft ? (
        <Notice tone="warning">
          No encontramos los datos de tu simulación. Revisa las condiciones antes de continuar.
        </Notice>
      ) : null}
      <LoanCalculator
        today={today}
        initialTerms={draft}
        renderActions={(quote) => (
          <CounterpartyForm
            role={role}
            submitLabel="Continuar a respaldos"
            name={counterpartyName}
            onNameChange={setCounterpartyName}
            // Stays busy until the next step opens, so a second click cannot create another agreement.
            isPending={createAgreement.isPending || createAgreement.isSuccess}
            onSubmit={(name) => create(quote, name)}
          />
        )}
      />
    </div>
  );
}
