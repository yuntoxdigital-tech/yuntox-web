import { describeConditions, displayName } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { downloadSchedulePdf } from '@/shared/lib/download-schedule-pdf';
import { createSchedulePdf, type SchedulePdf } from '@/shared/lib/schedule-pdf';
import { creatorRoleLabel, STATUS_LABELS } from '../domain/labels';
import { counterpartName, currentStatus } from '../domain/rules';
import type { Agreement } from '../domain/types';

export interface AgreementDocument {
  id: string;
  title: string;
}

const DISCLAIMER =
  'Vista previa. No acredita identidad, firma electrónica, entrega de dinero, pago, deuda ni obligación. No utilizar como contrato o pagaré real.';

/** Preview only: never a legal template or a signature certificate. */
const contentOf = (agreement: Agreement, document: AgreementDocument, banner: string): SchedulePdf => {
  const { folio, version, quote, progress } = agreement;
  const creatorRole = creatorRoleLabel(agreement);
  const { terms, installments } = quote;
  return {
    banner,
    title: document.title,
    details: [
      `Folio ${folio} · Versión ${version} · Estado: ${STATUS_LABELS[currentStatus(agreement, businessDate())]}`,
      `Acuerdo: ${displayName(terms)}`,
      `Contraparte: ${counterpartName(agreement)}${creatorRole ? ` · Rol del creador: ${creatorRole}` : ''}`,
      `Capital: ${formatMoney(terms.principalCents)} MXN · Interés: ${formatMoney(quote.interestCents)} · Total: ${formatMoney(quote.totalCents)}`,
      describeConditions(quote)
        .map(([label, value]) => `${label}: ${value}`)
        .join(' · '),
      `Cuotas registradas: ${progress.paidInstallments} de ${installments.length}`,
    ],
    disclaimer: DISCLAIMER,
    quote,
  };
};

export const downloadAgreementPdf = (agreement: Agreement, document: AgreementDocument): Promise<void> =>
  downloadSchedulePdf(
    `YUNTOX-borrador-${document.id}-${agreement.folio}-v${agreement.version}.pdf`,
    contentOf(agreement, document, 'BORRADOR SIN VALIDEZ JURÍDICA'),
  );

export async function agreementPdfBlob(
  agreement: Agreement,
  document: AgreementDocument,
  banner: string,
): Promise<Blob> {
  const { pdf } = await createSchedulePdf(contentOf(agreement, document, banner));
  return pdf.output('blob');
}
