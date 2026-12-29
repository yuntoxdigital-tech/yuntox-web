import 'server-only';
import { describeConditions, displayName, type LoanQuote } from '@/shared/domain/loan';
import {
  DOCUMENT_NAMES,
  type SignableDocument,
  type SigningParty,
  type SigningRequest,
} from '@/shared/domain/signing';
import { formatMoney } from '@/shared/lib/money';
import { createSchedulePdf } from '@/shared/lib/schedule-pdf';

const POINTS_PER_MILLIMETRE = 72 / 25.4;
const toPoints = (millimetres: number): number => Math.round(millimetres * POINTS_PER_MILLIMETRE);

const DISCLAIMER =
  'Documento de prueba generado en el ambiente de pruebas de DIGID. No tiene validez jurídica ni debe usarse como contrato o pagaré real.';

/** Who lends and who owes: without it the document would not say what each signature means. */
function describeRoles({ creatorRole, signers }: SigningRequest): { role: string; name: string }[] {
  const isLender = creatorRole === 'lender';
  const roles: Record<SigningParty, string> = {
    creator: isLender ? 'Prestamista' : 'Prestatario',
    counterparty: isLender ? 'Prestatario' : 'Prestamista',
    guarantor: 'Aval',
  };
  return signers.map(({ party, name }) => ({ role: roles[party], name }));
}

/** A PDF people sign, with the place reserved for each one in points. */
export async function createAgreementDocument(
  request: SigningRequest,
  quote: LoanQuote,
  type: SignableDocument,
) {
  const { folio } = request;
  const { pdf, signatureSpots } = await createSchedulePdf({
    banner: 'PRUEBA SIN VALIDEZ JURÍDICA',
    title: DOCUMENT_NAMES[type].label,
    details: [
      `Folio ${folio} · ${displayName(quote.terms)}`,
      describeRoles(request)
        .map(({ role, name }) => `${role}: ${name}`)
        .join(' · '),
      `Capital: ${formatMoney(quote.terms.principalCents)} MXN · Interés: ${formatMoney(quote.interestCents)} · Total: ${formatMoney(quote.totalCents)}`,
      describeConditions(quote)
        .map(([label, value]) => `${label}: ${value}`)
        .join(' · '),
    ],
    disclaimer: DISCLAIMER,
    quote,
    signers: describeRoles(request).map(({ role, name }) => `${name} (${role})`),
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
