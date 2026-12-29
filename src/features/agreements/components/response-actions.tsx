'use client';

import { useRef, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { focusFirstError } from '@/shared/lib/focus-first-error';
import { checkProtection, NO_ERRORS, toProtectionDraft } from '../domain/protection-draft';
import type { InvitedProposalProps } from './invited-proposal';
import { ResponseDialog, type Decision } from './response-dialog';
import { useSharer } from './sharer-context';
import { SupportFields } from './support-fields';

/** The data asked of who answers, the three answers and the confirmation of each. */
export function ResponseActions({ agreement, isPending, onRespond }: InvitedProposalProps) {
  const { role, version, safeguards, isInitiator } = agreement;
  const sharer = useSharer();
  // The demo aid answers for the other person from the account of who started: nothing is asked of it.
  const isOwnAccount = !isInitiator;
  const describes = isOwnAccount && role === 'borrower';
  const [typedName, setName] = useState<string | null>(null);
  const [draft, setDraft] = useState(() => toProtectionDraft(agreement));
  // What was tried: only accepting asks for the guarantor and the pledge.
  const [tried, setTried] = useState<Decision>();
  const isChecked = tried !== undefined;
  // The confirmation is for one version: if the agreement changes meanwhile, it closes.
  const [asked, setAsked] = useState<{ decision: Decision; version: number } | null>(null);
  const container = useRef<HTMLDivElement>(null);
  // Who already answered once is asked nothing it already wrote.
  const name = typedName ?? agreement.responderName ?? sharer.name;
  const hasName = name.trim().length >= 2;
  // Who does not describe them is checked as who lends, which asks for nothing.
  const support = checkProtection(describes ? role : 'lender', { ...draft, chosen: safeguards });

  const ask = (decision: Decision) => {
    setTried(decision);
    const isMissing = (isOwnAccount && !hasName) || (decision === 'accept' && !support.protection);
    if (!isMissing) return setAsked({ decision, version });
    focusFirstError(container.current);
  };

  const confirm = (decision: Decision, comment: string) => {
    const who = isOwnAccount ? { name: name.trim() } : {};
    if (decision === 'requestAdjustments') return onRespond({ type: decision, comment, ...who });
    if (decision === 'decline') return onRespond({ type: decision, ...who });
    const { guarantorContact, pledge } = describes ? (support.protection ?? {}) : {};
    onRespond({
      type: decision,
      ...who,
      ...(guarantorContact ? { guarantorContact } : {}),
      ...(pledge ? { pledge } : {}),
    });
  };

  return (
    <div ref={container} className="space-y-4 [&_input]:scroll-mt-24">
      {describes ? (
        <SupportFields
          draft={draft}
          errors={tried === 'accept' ? support.errors : NO_ERRORS}
          safeguards={safeguards}
          isContactAsked
          contactDescription="La persona que respaldará tu préstamo."
          isPledgeShown
          onChange={setDraft}
        />
      ) : null}
      {isOwnAccount ? (
        <TextField
          label="Tu nombre"
          hint="Así sabrá quién respondió."
          placeholder="Ej. Daniela López"
          autoComplete="name"
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={isChecked && !hasName ? 'Escribe tu nombre.' : undefined}
        />
      ) : null}
      <Button fullWidth disabled={isPending} onClick={() => ask('accept')}>
        Aceptar propuesta
      </Button>
      <Button variant="secondary" fullWidth disabled={isPending} onClick={() => ask('requestAdjustments')}>
        Solicitar ajustes
      </Button>
      <Button variant="neutral" fullWidth disabled={isPending} onClick={() => ask('decline')}>
        Rechazar
      </Button>
      <ResponseDialog
        agreement={agreement}
        decision={asked?.version === version ? asked.decision : null}
        isPending={isPending}
        onClose={() => setAsked(null)}
        onConfirm={confirm}
      />
    </div>
  );
}
