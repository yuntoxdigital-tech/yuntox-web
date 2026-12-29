import { Check, CreditCard } from 'lucide-react';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Card } from '@/shared/ui/card';
import type { PaymentView } from '../domain/payment';
import { FeeRows } from './fee-rows';
import { PayButton } from './pay-button';

/** Only what the product delivers for this payment. */
const INCLUDED = [
  'Generación de tu contrato de mutuo, tu pagaré o ambos, según lo acordado',
  'Firma electrónica de las partes con DIGID',
  'Descarga de los documentos firmados',
];

interface PaymentSummaryProps {
  token: string;
  view: PaymentView;
  canPay: boolean;
  isSecondary: boolean;
}

/** Folio, breakdown and total of what is still to be paid: nothing about either person. */
export function PaymentSummary({ token, view, canPay, isSecondary }: PaymentSummaryProps) {
  const { folio, fee, dueOn, state } = view;
  if (!fee || !folio) return null;
  return (
    <div className="space-y-4">
      <div className="rounded-card bg-primary p-[min(1.25rem,6vw)] text-white">
        <p className="text-xs font-semibold tracking-wide uppercase">Costo del servicio</p>
        <p className="text-[min(1.875rem,12vw)] font-extrabold tabular-nums">
          {formatMoney(fee.totalCents)} <span className="text-base">MXN</span>
        </p>
        <p className="text-sm wrap-anywhere">
          Folio {folio} · IVA incluido
          {dueOn && state === 'pending' ? ` · Paga a más tardar el ${formatDate(dueOn)}` : ''}
        </p>
      </div>
      <Card title="Lo que incluye">
        <ul className="space-y-2 text-sm">
          {INCLUDED.map((item) => (
            <li key={item} className="flex gap-2">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              <span className="min-w-0">{item}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Desglose" description="No incluye el préstamo, los intereses ni las cuotas.">
        <FeeRows fee={fee} />
      </Card>
      {canPay ? (
        <>
          <Card
            title="Tarjeta de crédito o débito"
            icon={CreditCard}
            tone="field"
            description="Es la forma de pago. La capturas en la página segura de Stripe: YUNTOX nunca te pide los datos de tu tarjeta."
          />
          <PayButton token={token} totalCents={fee.totalCents} isSecondary={isSecondary} />
        </>
      ) : null}
    </div>
  );
}
