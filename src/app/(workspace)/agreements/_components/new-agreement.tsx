'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { describeAgreementError } from '@/features/agreements/components/agreement-messages';
import { CounterpartyForm } from '@/features/agreements/components/counterparty-form';
import { useCreateAgreement } from '@/features/agreements/data/agreement-queries';
import { DEFAULT_SAFEGUARDS } from '@/features/agreements/domain/safeguards';
import type { CreatorRole } from '@/features/agreements/domain/types';
import { LoanCalculator } from '@/features/simulator/components/loan-calculator';
import { clearLoanDraft, readLoanDraft } from '@/features/simulator/data/loan-draft';
import { ROUTES } from '@/shared/config/routes';
import type { LoanQuote } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { ProgressBar } from '@/shared/ui/progress-bar';

interface NewAgreementProps {
  today: IsoDate;
  initialRole: CreatorRole;
  isQuick: boolean;
  hasSimulation: boolean;
}

const ROLE_OPTIONS: Record<CreatorRole, string> = {
  lender: 'Voy a prestar',
  borrower: 'Voy a pedir prestado',
};

function NewAgreementForm({ today, initialRole, isQuick, hasSimulation }: NewAgreementProps) {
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
        onSuccess: ({ folio }) => {
          clearLoanDraft();
          router.push(ROUTES.protection(folio));
        },
        onError: (error) => toast.error(describeAgreementError(error)),
      },
    );

  return (
    <div className="space-y-6">
      <ChoiceGroup
        legend="¿Qué quieres hacer?"
        name="role"
        options={ROLE_OPTIONS}
        selected={role}
        onChange={(event) => setRole(event.target.value as CreatorRole)}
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

export const NewAgreement = (props: NewAgreementProps) => (
  <>
    <PageHeader
      title={props.isQuick ? 'Crea un pagaré digital' : 'Crear acuerdo'}
      description="Define las condiciones y calcula los pagos. Nada se comparte hasta que lo decidas."
    />
    <div className="mb-6">
      <ProgressBar label="Paso 1 de 3 · Condiciones" value={1} max={3} />
    </div>
    <NewAgreementForm {...props} />
  </>
);
