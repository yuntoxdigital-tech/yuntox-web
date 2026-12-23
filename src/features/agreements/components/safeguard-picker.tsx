'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/money';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { canEditSafeguards } from '../domain/rules';
import { isReinforced, SAFEGUARD_IDS, SAFEGUARDS, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { FeeBreakdown } from './fee-breakdown';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

const LEVELS = [
  {
    tier: 'basic',
    title: 'Nivel básico',
    description: 'Validación de identidad entre conocidos. Sin firma electrónica.',
  },
  {
    tier: 'reinforced',
    title: 'Nivel reforzado',
    description: 'Documentos formales, firma y garantías adicionales.',
  },
] as const;

export function SafeguardPicker({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const [selected, setSelected] = useState<SafeguardId[]>(agreement.safeguards);
  if (!canEditSafeguards(agreement)) return <UnavailableStep folio={agreement.folio} />;

  const toggle = (id: SafeguardId) =>
    setSelected(selected.includes(id) ? selected.filter((current) => current !== id) : [...selected, id]);
  const save = () =>
    action.run(
      { type: 'chooseSafeguards', safeguards: SAFEGUARD_IDS.filter((id) => selected.includes(id)) },
      { onDone: () => router.push(ROUTES.review(agreement.folio)) },
    );
  const principal = formatMoney(agreement.quote.terms.principalCents);

  return (
    <>
      <PageHeader
        title={agreement.role === 'borrower' ? '¿Qué respaldos ofreces?' : '¿Qué respaldos necesitas?'}
        description={`Elige lo que acompañará tu acuerdo de ${principal} MXN.`}
      />
      <div className="mb-6">
        <ProgressBar label="Paso 2 de 3 · Protección" value={2} max={3} />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {LEVELS.map(({ tier, title, description }) => (
            <Card
              key={tier}
              title={title}
              description={description}
              action={tier === 'reinforced' ? <Badge tone="accent">Mayor respaldo</Badge> : null}
            >
              <div className="divide-y divide-line">
                {SAFEGUARD_IDS.filter((id) => SAFEGUARDS[id].tier === tier).map((id) => (
                  <Checkbox
                    key={id}
                    label={SAFEGUARDS[id].label}
                    description={SAFEGUARDS[id].detail}
                    checked={selected.includes(id)}
                    onChange={() => toggle(id)}
                  />
                ))}
              </div>
            </Card>
          ))}
          <Notice>
            La disponibilidad de firma electrónica y conservación documental (NOM-151) depende de la
            formalización.
          </Notice>
        </div>
        <div className="space-y-6 lg:sticky lg:top-20">
          <Card
            title="Costo del servicio"
            description="Un solo pago al formalizar. No se cobra al compartir."
          >
            <FeeBreakdown
              principalCents={agreement.quote.terms.principalCents}
              isReinforcedLevel={isReinforced(selected)}
            />
          </Card>
          <div className="flex flex-wrap gap-3">
            <Button fullWidth isLoading={action.isPending} onClick={save}>
              Continuar a la revisión
            </Button>
            <ButtonLink href={ROUTES.edit(agreement.folio)} variant="ghost" fullWidth>
              Volver a las condiciones
            </ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
