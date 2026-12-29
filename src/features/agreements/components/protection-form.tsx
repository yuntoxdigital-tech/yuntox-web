'use client';

import { ArrowRight, Info } from 'lucide-react';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { formatMoney } from '@/shared/lib/money';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { ModifiedMark } from '@/shared/ui/modified-mark';
import { Notice } from '@/shared/ui/notice';
import { focusFirstError } from '@/shared/lib/focus-first-error';
import {
  requiredNote,
  SAFEGUARD_IDS,
  SAFEGUARDS,
  withRequired,
  type SafeguardId,
} from '../domain/safeguards';
import type { Agreement, AgreementProtection } from '../domain/types';
import { checkProtection, NO_ERRORS, type ProtectionDraft } from '../domain/protection-draft';
import { LegalNotices } from './legal-notices';
import { ProtectionMeter } from './protection-meter';
import { ServiceCostCard } from './service-cost-card';
import { SupportFields } from './support-fields';

const LEVELS = [
  {
    tier: 'basic',
    title: 'Nivel 1 — Básico',
    description: 'Validación de identidad básica entre conocidos.',
  },
  {
    tier: 'reinforced',
    title: 'Aumenta la protección — Nivel 2',
    description: 'Documentos formales y respaldo jurídico en México.',
  },
] as const;

/** Level 2 shows titles only, and which documents are signed. */
const labelOf = (id: SafeguardId) => {
  const { label, kind } = SAFEGUARDS[id];
  if (kind !== 'document') return label;
  return (
    <>
      {label} <Badge tone="primary">Firma electrónica</Badge>
    </>
  );
};

const detailOf = (id: SafeguardId): string | null =>
  SAFEGUARDS[id].tier === 'basic' ? SAFEGUARDS[id].detail : null;

interface ProtectionFormProps {
  agreement: Pick<Agreement, 'role' | 'counterpartyName' | 'quote'>;
  initial: ProtectionDraft;
  /** The version being corrected, to mark what differs. */
  original?: ProtectionDraft;
  onChange?: (draft: ProtectionDraft) => void;
  submitLabel: string;
  isPending?: boolean;
  onSubmit: (protection: AgreementProtection) => void;
  back: ReactNode;
}

export function ProtectionForm({
  agreement: { role, counterpartyName, quote },
  initial,
  original,
  onChange,
  submitLabel,
  isPending = false,
  onSubmit,
  back,
}: ProtectionFormProps) {
  const [draft, setDraft] = useState(initial);
  // After the first attempt the errors follow what is being corrected.
  const [isChecked, setIsChecked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const isBorrower = role === 'borrower';
  const selected = withRequired(draft.chosen);
  const errors = isChecked ? checkProtection(role, draft).errors : NO_ERRORS;
  const before = original ? withRequired(original.chosen) : null;

  const update = (next: ProtectionDraft) => {
    setDraft(next);
    onChange?.(next);
  };
  const toggle = (id: SafeguardId) =>
    update({
      ...draft,
      chosen: draft.chosen.includes(id)
        ? draft.chosen.filter((current) => current !== id)
        : [...draft.chosen, id],
    });

  const submit = () => {
    const result = checkProtection(role, draft);
    setIsChecked(true);
    if (result.protection) onSubmit(result.protection);
    else focusFirstError(form.current);
  };

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="space-y-6 [&_input]:scroll-mt-24"
    >
      {/* Below the page header, so it stays in view while safeguards are marked. On a screen shorter than
          35rem it is not fixed: the offset turns negative and it scrolls away. The extra scroll margin of the
          inputs keeps a focused one from ending up behind it. */}
      <div className="sticky top-[min(4rem,calc((100dvh-35rem)*999))] z-10">
        <ProtectionMeter safeguards={selected} />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {LEVELS.map(({ tier, title, description }) => (
            <Fragment key={tier}>
              {tier === 'reinforced' ? (
                <p className="flex items-center gap-3 text-center text-xs font-semibold text-primary uppercase before:h-px before:flex-1 before:bg-violet after:h-px after:flex-1 after:bg-violet">
                  O elige mayor certeza legal
                </p>
              ) : null}
              <div className={tier === 'reinforced' ? '*:border-t-4 *:border-t-primary' : undefined}>
                <Card
                  title={title}
                  description={description}
                  {...(tier === 'basic'
                    ? { action: <Badge tone="success">Sin firma electrónica</Badge> }
                    : {})}
                >
                  <div className="divide-y divide-line">
                    {SAFEGUARD_IDS.filter((id) => SAFEGUARDS[id].tier === tier).map((id) => {
                      const note = requiredNote(id, draft.chosen);
                      return (
                        <div key={id}>
                          <Checkbox
                            label={labelOf(id)}
                            description={note ?? detailOf(id)}
                            checked={selected.includes(id)}
                            isLocked={note !== null}
                            onChange={() => toggle(id)}
                          />
                          {before && before.includes(id) !== selected.includes(id) ? <ModifiedMark /> : null}
                        </div>
                      );
                    })}
                  </div>
                  {tier === 'basic' ? (
                    <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                      <span>Selecciona los campos que requieres para este préstamo.</span>
                    </p>
                  ) : null}
                </Card>
              </div>
            </Fragment>
          ))}
          <SupportFields
            draft={draft}
            original={original}
            errors={errors}
            safeguards={selected}
            isContactAsked={isBorrower}
            contactDescription={isBorrower ? null : `${counterpartyName} llenará estos datos al aceptar.`}
            isPledgeShown={isBorrower}
            onChange={update}
          />
          <LegalNotices safeguards={selected} />
          <Notice title="Aviso informativo">
            La tasa de interés es acordada y aceptada por ambas partes. YUNTOX no interviene en su definición.
          </Notice>
        </div>
        <div className="space-y-6">
          <ServiceCostCard
            description={`Un solo pago al formalizar tu acuerdo de ${formatMoney(quote.terms.principalCents)}. No se cobra al compartir.`}
            principalCents={quote.terms.principalCents}
            safeguards={selected}
          />
        </div>
        {/* Last in the form, so nobody meets the button before reaching the end. */}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" fullWidth trailingIcon={ArrowRight} isLoading={isPending}>
            {submitLabel}
          </Button>
          {back}
        </div>
      </div>
    </form>
  );
}
