/** The context line of "Mis acuerdos". */
import { businessDate, daysBetween, type IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import * as rules from './rules';
import { viewOf } from './stage';
import type { Agreement } from './types';

const DAY = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const shortDay = (date: IsoDate) => DAY.format(Date.parse(`${date}T00:00:00Z`)).replace('.', '');

function acceptedLine(agreement: Agreement, today: IsoDate): string | null {
  if (!rules.isFeeSettled(agreement))
    return agreement.progress.paymentPending && agreement.isInitiator
      ? null
      : 'Condiciones aceptadas · Pendiente de pago';
  const awaitsGuarantor =
    rules.needsGuarantor(agreement) &&
    !agreement.progress.signatures.includes('guarantor') &&
    !rules.isGuarantorGone(agreement, today);
  return awaitsGuarantor ? 'Esperando firma del aval' : null;
}

function runningLine(agreement: Agreement, today: IsoDate): string | null {
  const next = rules.nextInstallment(agreement);
  if (!next || rules.isAwaitingReceipt(agreement)) return null;
  const amount = formatMoney(next.paymentCents);
  if (rules.isNextInstallmentOverdue(agreement, today)) {
    const days = daysBetween(next.date, today);
    return `Pago vencido: ${amount} MXN (hace ${days} ${days === 1 ? 'día' : 'días'})`;
  }
  // Marked late by hand before its date: the table has no words for it.
  if (agreement.status === 'late') return null;
  const paid = agreement.progress.paidInstallments;
  return `Próx. cuota: ${amount} el ${shortDay(next.date)} · ${paid}/${agreement.quote.installments.length}`;
}

function tableLine(agreement: Agreement, today: IsoDate): string | null {
  const total = agreement.quote.installments.length;
  switch (rules.currentStatus(agreement, today)) {
    case 'sent':
      return 'Borrador · Enviado por WhatsApp';
    case 'accepted':
      return acceptedLine(agreement, today);
    case 'formalized':
      return 'Pagado y Firmado por todas las partes';
    case 'active':
    case 'late':
      return runningLine(agreement, today);
    case 'settled':
      return `${total}/${total} cuotas pagadas · Finiquito listo`;
    case 'declined':
      return `Solicitud declinada el ${shortDay(businessDate(new Date(agreement.updatedAt)))}`;
    // Not in the table: a draft not shared yet, changes asked for and cancellations.
    case 'draft':
    case 'adjustmentsRequested':
    case 'cancelled':
      return null;
  }
}

/** The states the table does not have keep the line of the detail. */
export const listLine = (agreement: Agreement, today: IsoDate): string =>
  tableLine(agreement, today) ?? viewOf(agreement, today).line;
