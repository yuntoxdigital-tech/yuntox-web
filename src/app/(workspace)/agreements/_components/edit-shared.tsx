'use client';

import { ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AdjustmentNotice } from '@/features/agreements/components/adjustment-notice';
import { AgreementSummary } from '@/features/agreements/components/agreement-summary';
import { ChangeList } from '@/features/agreements/components/change-list';
import { CounterpartyField } from '@/features/agreements/components/counterparty-field';
import { ProtectionForm } from '@/features/agreements/components/protection-form';
import { OutdatedEditNotice } from '@/features/agreements/components/outdated-edit-notice';
import { protectionTitle } from '@/features/agreements/components/protection-title';
import { ShareDialog } from '@/features/agreements/components/share-dialog';
import { StepProgress } from '@/features/agreements/components/step-progress';
import { UnavailableStep } from '@/features/agreements/components/unavailable-step';
import { useAgreementAction } from '@/features/agreements/components/use-agreement-action';
import { resendMemory, resendNotice } from '@/features/agreements/data/resend-memory';
import { withSuggestedName } from '@/features/agreements/domain/lifecycle';
import { checkProtection, toProtectionDraft } from '@/features/agreements/domain/protection-draft';
import {
  canEditTerms,
  counterpartyNameError,
  isFirstPaymentPast,
  toCreatorRole,
} from '@/features/agreements/domain/rules';
import type { Agreement, AgreementProtection, AgreementTerms } from '@/features/agreements/domain/types';
import { LoanCalculator } from '@/features/simulator/components/loan-calculator';
import { toFormValues } from '@/features/simulator/domain/loan-form-values';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { businessDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { TextLink } from '@/shared/ui/text-link';
import { sharedEditMemory } from './shared-edit-memory';
import { useCounterparty } from './use-counterparty';
import { useEditStep } from './use-edit-step';
import { useSharedEdit } from './use-shared-edit';

const TITLES = { 1: 'Modifica las condiciones', 3: 'Revisa los cambios' } as const;
const STEPS = { 1: 'Condiciones', 2: 'Protección', 3: 'Revisión general' } as const;

// The address is read directly: the router's copy is still the old one right after restarting the editor.
const isWaitingToBeSent = (agreement: Agreement): boolean =>
  IS_DEMO &&
  new URLSearchParams(window.location.search).get('step') === '3' &&
  resendMemory.isPending(agreement);

const hasTerms = (quote: AgreementTerms['quote'] | null, name: string): boolean =>
  quote !== null && !counterpartyNameError(name) && !isFirstPaymentPast(quote, businessDate());

/** Time can also close it while the person is still writing. */
const isClosedToEdit = (original: Agreement, current: Agreement): boolean =>
  current.closingReason === 'expired' || !canEditTerms(original);

/** The version that would be saved, to review it before. */
const toProposed = (
  original: Agreement,
  { counterpartyName, quote }: AgreementTerms,
  protection: AgreementProtection,
): Agreement => ({
  ...original,
  counterpartyName,
  quote: withSuggestedName(quote),
  guarantorContact: undefined,
  pledge: undefined,
  ...protection,
});

/** After sharing, the three steps are gathered and saved together as the next version. */
export function EditShared({ agreement, onRestart }: { agreement: Agreement; onRestart: () => void }) {
  const router = useRouter();
  const { original, counterpartyName, quote: newQuote, draft, keep, formMemory } = useSharedEdit(agreement);
  // Saving on top of a newer version than the one the person started from fails instead of overwriting it.
  const action = useAgreementAction(original);
  // The share dialog needs its own: the one that saved stays busy so it cannot save twice.
  const sharing = useAgreementAction(agreement);
  const { folio, quote } = original;
  const role = toCreatorRole(original.role);
  const counterparty = useCounterparty(counterpartyName);
  // Only reloading the last step before sending again brings the dialog back: opening the editor again does not.
  const [isSharing, setIsSharing] = useState(() => isWaitingToBeSent(agreement));
  const [initialDraft] = useState(draft);
  const protection = checkProtection(role, draft).protection;
  // The browser can go forward to a later step after the name was erased.
  const { step, container, goTo, goBack } = useEditStep(
    hasTerms(newQuote, counterparty.name),
    protection !== null,
  );

  if (isClosedToEdit(original, agreement)) return <UnavailableStep folio={folio} />;

  const isOutdated = agreement.updatedAt !== original.updatedAt && !action.isBusy && !isSharing;
  const terms = newQuote && { counterpartyName: counterparty.name, quote: newQuote };
  const proposed = terms && protection ? toProposed(original, terms, protection) : null;
  const leave = () => router.replace(ROUTES.agreement(folio));
  const sent = () => {
    resendMemory.forget(agreement);
    leave();
  };

  const totalView = role === 'borrower' ? 'willPay' : 'willReceive';
  const resend = () => {
    if (!terms || !protection) return;
    action.run(
      { type: 'changeTerms', terms, protection },
      {
        // The share dialog that opens says it, and a notice would close it.
        success: '',
        onDone: () => {
          sharedEditMemory.forget(original);
          // Only the demo sends nothing by itself, so only there something is left to mark.
          if (IS_DEMO) resendMemory.mark({ ...original, version: original.version + 1 });
          setIsSharing(true);
        },
      },
    );
  };

  return (
    <div ref={container} tabIndex={-1} className="focus:outline-none">
      <StepProgress step={STEPS[step]} />
      <PageHeader
        eyebrow={`Folio ${folio}`}
        title={{ ...TITLES, 2: protectionTitle(role) }[step]}
        description="La versión actual permanece intacta hasta que guardes y reenvíes."
      />
      {isOutdated ? <OutdatedEditNotice onRestart={onRestart} /> : null}

      {/* All steps stay mounted, so going back keeps what was written. */}
      <div hidden={step !== 1} className="space-y-6">
        <AdjustmentNotice agreement={original} />
        <LoanCalculator
          today={quote.terms.startDate}
          initialTerms={quote.terms}
          memory={formMemory}
          perspective={role}
          totalView={totalView}
          extras={{
            original: toFormValues(quote.terms),
            onAttempt: counterparty.require,
            minFirstPayment: businessDate(),
            calculateLabel: 'Calcular desglose',
            leading: (
              <CounterpartyField
                role={role}
                isModified={counterparty.name !== original.counterpartyName}
                {...counterparty.fieldProps}
                onChange={(name) => {
                  counterparty.fieldProps.onChange(name);
                  keep({ counterpartyName: name });
                }}
              />
            ),
          }}
          isExportSecondary
          renderActions={(newQuote) => (
            <Button
              fullWidth
              trailingIcon={ArrowRight}
              onClick={() => {
                if (!counterparty.check()) return;
                keep({ quote: newQuote });
                goTo(2);
              }}
            >
              Continuar al paso 2
            </Button>
          )}
        />
      </div>
      <div hidden={step !== 2}>
        <ProtectionForm
          agreement={{ role, counterpartyName: counterparty.name, quote: newQuote ?? quote }}
          initial={initialDraft}
          original={toProtectionDraft(original)}
          onChange={(next) => keep({ draft: next })}
          submitLabel="Continuar al paso 3"
          onSubmit={() => goTo(3)}
          back={
            <Button variant="ghost" fullWidth onClick={goBack}>
              Regresar
            </Button>
          }
        />
      </div>
      {step === 3 && proposed ? (
        <AgreementSummary
          agreement={proposed}
          totalView={totalView}
          aside={<ChangeList current={original} proposed={proposed} />}
          actions={
            <>
              <Button fullWidth isLoading={action.isBusy} onClick={resend}>
                Guardar y reenviar
              </Button>
              <Button variant="ghost" fullWidth disabled={action.isBusy} onClick={goBack}>
                Volver a los respaldos
              </Button>
            </>
          }
        />
      ) : null}
      {/* At the end of every step. What was written is dropped only when the person says so. */}
      <p className="mt-4 text-center">
        <TextLink href={ROUTES.agreement(folio)} onClick={() => sharedEditMemory.forget(original)}>
          Cancelar y mantener versión previa
        </TextLink>
      </p>
      <ShareDialog
        agreement={agreement}
        action={sharing}
        isOpen={isSharing}
        onClose={leave}
        onShared={sent}
        notice={resendNotice(agreement.version)}
      />
    </div>
  );
}
