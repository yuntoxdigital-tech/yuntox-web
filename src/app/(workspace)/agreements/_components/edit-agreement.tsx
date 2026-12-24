'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CounterpartyForm } from '@/features/agreements/components/counterparty-form';
import { ResendDialog } from '@/features/agreements/components/resend-dialog';
import { UnavailableStep } from '@/features/agreements/components/unavailable-step';
import { useAgreementAction } from '@/features/agreements/components/use-agreement-action';
import { canEditTerms, toCreatorRole } from '@/features/agreements/domain/rules';
import type { Agreement, AgreementTerms } from '@/features/agreements/domain/types';
import { LoanCalculator } from '@/features/simulator/components/loan-calculator';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { PageHeader } from '@/shared/ui/page-header';

export function EditAgreement({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const [proposed, setProposed] = useState<AgreementTerms | null>(null);
  const { folio, status, quote, counterpartyName } = agreement;
  // What the person compared when confirming: the saved answer replaces the agreement before the page leaves.
  const [confirmed, setConfirmed] = useState<AgreementTerms | null>(null);
  const [name, setName] = useState(counterpartyName);
  if (!canEditTerms(agreement) && !action.isBusy) return <UnavailableStep folio={folio} />;

  const isDraft = status === 'draft';
  const save = (terms: AgreementTerms) =>
    action.run(
      { type: 'changeTerms', terms },
      {
        success: isDraft ? 'Condiciones guardadas.' : 'Propuesta reenviada (demostración).',
        onDone: () => router.replace(isDraft ? ROUTES.review(folio) : ROUTES.agreement(folio)),
      },
    );

  return (
    <>
      <PageHeader
        eyebrow={`Folio ${folio}`}
        title="Modifica las condiciones"
        description="La versión actual permanece intacta hasta que confirmes los cambios."
        action={
          <ButtonLink href={ROUTES.agreement(folio)} variant="ghost">
            Descartar cambios
          </ButtonLink>
        }
      />
      <LoanCalculator
        today={quote.terms.startDate}
        initialTerms={quote.terms}
        renderActions={(newQuote) => (
          <CounterpartyForm
            role={toCreatorRole(agreement.role)}
            name={name}
            onNameChange={setName}
            submitLabel={isDraft ? 'Guardar cambios' : 'Revisar cambios y reenviar'}
            isPending={action.isBusy}
            onSubmit={(newName) => {
              const terms = { counterpartyName: newName, quote: newQuote };
              if (isDraft) save(terms);
              else setProposed(terms);
            }}
          />
        )}
      />
      <ResendDialog
        current={action.isBusy && confirmed ? confirmed : { counterpartyName, quote }}
        proposed={proposed}
        isPending={action.isBusy}
        onClose={() => setProposed(null)}
        onConfirm={() => {
          if (!proposed) return;
          setConfirmed({ counterpartyName, quote });
          save(proposed);
        }}
      />
    </>
  );
}
