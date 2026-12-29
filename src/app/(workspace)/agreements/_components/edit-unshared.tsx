'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { OutdatedEditNotice } from '@/features/agreements/components/outdated-edit-notice';
import { CounterpartyField } from '@/features/agreements/components/counterparty-field';
import { StepProgress } from '@/features/agreements/components/step-progress';
import { UnavailableStep } from '@/features/agreements/components/unavailable-step';
import { useAgreementAction } from '@/features/agreements/components/use-agreement-action';
import { canEditTerms, toCreatorRole } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { LoanCalculator } from '@/features/simulator/components/loan-calculator';
import { ROUTES } from '@/shared/config/routes';
import { businessDate } from '@/shared/lib/dates';
import type { LoanQuote } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { PageHeader } from '@/shared/ui/page-header';
import { useCounterparty } from './use-counterparty';

/** Before sharing, each step saves on its own. */
export function EditUnshared({ agreement, onRestart }: { agreement: Agreement; onRestart: () => void }) {
  const router = useRouter();
  // Saved over the version it was opened with: a newer one makes it fail instead of being overwritten.
  const [original] = useState(agreement);
  const action = useAgreementAction(original);
  const { folio, quote } = original;
  const role = toCreatorRole(original.role);
  const counterparty = useCounterparty(original.counterpartyName);
  if (!canEditTerms(original)) return <UnavailableStep folio={folio} />;
  const isOutdated = agreement.updatedAt !== original.updatedAt && !action.isBusy;

  const save = (newQuote: LoanQuote) => {
    if (!counterparty.check()) return;
    action.run(
      { type: 'changeTerms', terms: { counterpartyName: counterparty.name, quote: newQuote } },
      {
        success: 'Condiciones guardadas.',
        // On to step 2, so the safeguards can be changed too before the review.
        onDone: () => router.replace(ROUTES.protection(folio)),
      },
    );
  };

  return (
    <>
      <StepProgress step="Condiciones" />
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
      {isOutdated ? <OutdatedEditNotice onRestart={onRestart} /> : null}
      <LoanCalculator
        today={quote.terms.startDate}
        initialTerms={quote.terms}
        perspective={role}
        totalView={role === 'borrower' ? 'interest' : 'total'}
        extras={{
          onAttempt: counterparty.require,
          minFirstPayment: businessDate(),
          calculateLabel: 'Calcular desglose',
          leading: <CounterpartyField role={role} {...counterparty.fieldProps} />,
        }}
        renderActions={(newQuote) => (
          <Button fullWidth isLoading={action.isBusy} onClick={() => save(newQuote)}>
            Guardar cambios
          </Button>
        )}
      />
    </>
  );
}
