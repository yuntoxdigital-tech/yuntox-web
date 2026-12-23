import 'server-only';
import { describeConditions, displayName, type LoanQuote } from '@/shared/domain/loan';
import type { SigningRequest } from '@/shared/domain/signing';
import { formatMoney } from '@/shared/lib/money';
import { createSchedulePdf } from '@/shared/lib/schedule-pdf';

const POINTS_PER_MILLIMETRE = 72 / 25.4;
const toPoints = (millimetres: number): number => Math.round(millimetres * POINTS_PER_MILLIMETRE);

const DISCLAIMER =
  'Documento de prueba generado en el ambiente de pruebas de DIGID. No tiene validez jurídica ni debe usarse como contrato o pagaré real.';

/** The PDF people sign, with the place reserved for each one in points. */
export async function createAgreementDocument({ folio, signers }: SigningRequest, quote: LoanQuote) {
  const { pdf, signatureSpots } = await createSchedulePdf({
    banner: 'PRUEBA SIN VALIDEZ JURÍDICA',
    title: 'Acuerdo de préstamo',
    details: [
      `Folio ${folio} · ${displayName(quote.terms)}`,
      `Participantes: ${signers.map(({ name }) => name).join(', ')}`,
      `Capital: ${formatMoney(quote.terms.principalCents)} MXN · Interés: ${formatMoney(quote.interestCents)} · Total: ${formatMoney(quote.totalCents)}`,
      describeConditions(quote)
        .map(([label, value]) => `${label}: ${value}`)
        .join(' · '),
    ],
    disclaimer: DISCLAIMER,
    quote,
    signers: signers.map(({ name }) => name),
  });
  const { pageSize } = pdf.internal;
  return {
    file: new Blob([pdf.output('arraybuffer')], { type: 'application/pdf' }),
    spots: signatureSpots.map(({ page, left, top }) => ({
      page,
      left: toPoints(left),
      top: toPoints(top),
      pageWidth: toPoints(pageSize.getWidth()),
      pageHeight: toPoints(pageSize.getHeight()),
    })),
  };
}
