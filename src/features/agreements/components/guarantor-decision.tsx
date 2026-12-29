'use client';

import { Banknote, CalendarClock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { capitalize } from '@/shared/lib/capitalize';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { DraftNotice } from '@/shared/ui/draft-notice';
import { notifyError } from '@/shared/ui/notify-error';
import { PageHeader } from '@/shared/ui/page-header';
import { formatDate } from '@/shared/lib/dates';
import { useGuarantorAnswer } from '../data/guarantor-invitation-queries';
import type { Agreement } from '../domain/types';
import { FinancialConditions } from './financial-conditions';
import { GuarantorDeclineDialog } from './guarantor-decline-dialog';
import { GuarantorDetailDialog } from './guarantor-detail-dialog';
import { GuarantorParticipants } from './guarantor-participants';
import { GuarantorSummary } from './guarantor-summary';

type OpenDialog = 'detail' | 'decline' | null;

/** What the loan is and what backing it means, before deciding. Nothing is signed here. */
export function GuarantorDecision({ token, agreement }: { token: string; agreement: Agreement }) {
  const respond = useGuarantorAnswer(token);
  const [isChecked, setIsChecked] = useState(false);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const { quote, safeguards, counterpartyName } = agreement;
  const borrower = capitalize(counterpartyName);
  const last = quote.installments.at(-1);
  const close = () => setOpenDialog(null);
  const showDetail = () => setOpenDialog('detail');

  return (
    <div className="space-y-5">
      <Badge tone="primary">Solicitud de aval</Badge>
      <PageHeader
        title={`${borrower} te pidió ser su aval`}
        description="Revisa con calma antes de decidir. Nada se firma en esta pantalla."
      />
      <GuarantorSummary folio={agreement.folio} quote={quote} />
      <GuarantorParticipants agreement={agreement} />
      <Card title="Lo que significa ser aval">
        <div className="space-y-3 text-sm leading-relaxed">
          <ul className="space-y-2">
            {(
              [
                [ShieldCheck, 'Respaldas el pago completo.'],
                [Banknote, `Si ${borrower.split(' ')[0]} no paga, te pueden cobrar a ti.`],
                [
                  CalendarClock,
                  `Tu compromiso dura hasta el último pago${last ? ` (${formatDate(last.date)})` : ''}.`,
                ],
              ] as const
            ).map(([Icon, text]) => (
              <li key={text} className="flex items-start gap-2">
                <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                <span className="min-w-0">{text}</span>
              </li>
            ))}
          </ul>
          <DraftNotice />
        </div>
      </Card>
      <FinancialConditions quote={quote} safeguards={safeguards} showsPaymentDates>
        {/* A ghost button: its text lines up with the edges, not its padding. */}
        <div className="-mx-[min(1.25rem,6vw)] mt-2">
          <Button variant="ghost" onClick={showDetail}>
            Ver detalle y tabla de pagos
          </Button>
        </div>
      </FinancialConditions>
      <Checkbox
        label="He leído con atención y acepto las responsabilidades jurídicas asociadas al rol de aval y obligado solidario"
        checked={isChecked}
        onChange={(event) => setIsChecked(event.target.checked)}
      />
      <div className="space-y-3">
        <Button
          fullWidth
          disabled={!isChecked}
          isLoading={respond.isPending && openDialog === null}
          onClick={() =>
            respond.mutate(
              { seen: agreement, answer: { type: 'accept' } },
              { onError: (error) => notifyError(error) },
            )
          }
        >
          Acepto ser aval
        </Button>
        <Button variant="secondary" fullWidth onClick={showDetail}>
          Ver detalle del acuerdo
        </Button>
        <Button variant="ghost" fullWidth onClick={() => setOpenDialog('decline')}>
          No puedo ser aval
        </Button>
      </div>
      <GuarantorDetailDialog isOpen={openDialog === 'detail'} quote={quote} onClose={close} />
      <GuarantorDeclineDialog
        isOpen={openDialog === 'decline'}
        isPending={respond.isPending}
        onClose={close}
        onConfirm={(reason) =>
          respond.mutate(
            { seen: agreement, answer: { type: 'decline', ...(reason ? { reason } : {}) } },
            { onSuccess: close, onError: (error) => notifyError(error) },
          )
        }
      />
    </div>
  );
}
