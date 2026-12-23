import { describeFrequency, describeLateFee, displayName } from '@/shared/domain/loan';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { downloadSchedulePdf } from '@/shared/lib/schedule-pdf';
import { ROLE_LABELS, STATUS_COPY } from '../domain/labels';
import { feeTotalCents } from '../domain/rules';
import type { Agreement } from '../domain/types';

export interface AgreementDocument {
  id: string;
  title: string;
}

const DISCLAIMER =
  'Vista previa ficticia. No acredita identidad, firma electrónica, entrega de dinero, pago, deuda ni obligación. No utilizar como contrato o pagaré real.';

/** Preview only: never a legal template or a signature certificate. */
export function downloadAgreementPdf(agreement: Agreement, document: AgreementDocument): Promise<void> {
  const { folio, version, role, status, counterpartyName, quote, progress } = agreement;
  const { terms, installments } = quote;
  return downloadSchedulePdf({
    filename: `YUNTOX-DEMO-${document.id}-${folio}-v${version}.pdf`,
    banner: 'DEMOSTRACIÓN SIN VALIDEZ JURÍDICA',
    title: document.title,
    details: [
      `Folio ${folio} · Versión ${version} · Estado simulado: ${STATUS_COPY[status].label}`,
      `Acuerdo: ${displayName(terms)}`,
      `Contraparte: ${counterpartyName} · Rol del creador: ${ROLE_LABELS[role]}`,
      `Capital: ${formatMoney(terms.principalCents)} MXN · Interés: ${formatMoney(quote.interestCents)} · Total: ${formatMoney(quote.totalCents)}`,
      `Frecuencia: ${describeFrequency(terms)} · ${installments.length} cuotas · Inicio: ${formatDate(terms.startDate)}`,
      `Cargo por atraso: ${describeLateFee(terms.lateFee)}`,
      `Servicio de formalización (estimado): ${formatMoney(feeTotalCents(agreement))} MXN`,
      `Cuotas registradas en la demostración: ${progress.paidInstallments} de ${installments.length}`,
    ],
    disclaimer: DISCLAIMER,
    quote,
  });
}
