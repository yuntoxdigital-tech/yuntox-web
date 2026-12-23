import { describeConditions, displayName, type LoanQuote } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { downloadSchedulePdf } from '@/shared/lib/schedule-pdf';

const DISCLAIMER =
  'Esta tabla es una simulación informativa, no un contrato ni un pagaré. No constituye una oferta de crédito ni garantiza el pago o la recuperación del dinero. Los cargos por atraso no se incluyen en el calendario. Las equivalencias porcentuales son orientativas y no son CAT.\n\nYUNTOX ofrece herramientas digitales para documentar, formalizar y dar seguimiento a acuerdos entre personas. No presta dinero, no capta recursos ni es una institución financiera.';

export const downloadSimulationPdf = (quote: LoanQuote): Promise<void> =>
  downloadSchedulePdf({
    filename: 'YUNTOX-simulacion.pdf',
    banner: 'SIMULACIÓN NO VINCULANTE',
    title: displayName(quote.terms),
    details: [
      `Total a liquidar: ${formatMoney(quote.totalCents)} MXN`,
      `Capital: ${formatMoney(quote.terms.principalCents)} · Interés: ${formatMoney(quote.interestCents)} · Cuota: ${formatMoney(quote.regularPaymentCents)}`,
      describeConditions(quote)
        .map(([label, value]) => `${label}: ${value}`)
        .join(' · '),
    ],
    disclaimer: DISCLAIMER,
    quote,
  });
