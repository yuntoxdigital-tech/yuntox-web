import { installmentTotals } from '../domain/loan/engine';
import type { Installment, LoanQuote } from '../domain/loan/types';
import { formatDate } from './dates';
import { formatMoney } from './money';
import { toPrintableText } from './printable-text';
import { drawSignaturePage } from './signature-page';

export interface SchedulePdf {
  banner: string;
  title: string;
  details: string[];
  disclaimer: string;
  quote: LoanQuote;
  /** Adds a last page with a place for each person to sign. */
  signers?: readonly string[];
}

const MARGIN = 14;
const NAVY = '#100b68';
const INK = '#18182a';
const FIELD = '#f2f1fc';

const toRow = ({ number, date, paymentCents, balanceCents, split }: Installment): string[] => [
  String(number),
  formatDate(date),
  formatMoney(paymentCents),
  ...(split ? [formatMoney(split.interestCents), formatMoney(split.principalCents)] : []),
  formatMoney(balanceCents),
];

/** Column titles and the last row, with the sum of every column that has one. */
export function scheduleColumns({ terms, installments }: LoanQuote) {
  const hasSplit = terms.interest.method !== 'fixed';
  const { paymentCents, split } = installmentTotals(installments);
  return {
    head: ['N.º', 'Fecha', 'Pago', ...(hasSplit ? ['Interés', 'Capital', 'Saldo'] : ['Restante'])],
    totals: [
      '',
      'Totales',
      formatMoney(paymentCents),
      ...(split ? [formatMoney(split.interestCents), formatMoney(split.principalCents)] : []),
      '',
    ],
  };
}

/** Works in the browser and on the server. The library is loaded only when it is needed. */
export async function createSchedulePdf({
  banner,
  title,
  details,
  disclaimer,
  quote,
  signers = [],
}: SchedulePdf) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF();
  const textWidth = pdf.internal.pageSize.getWidth() - MARGIN * 2;
  const pageHeight = pdf.internal.pageSize.getHeight();

  pdf.setTextColor(NAVY).setFont('helvetica', 'bold').setFontSize(20);
  const titleLines = pdf.splitTextToSize(toPrintableText(title), textWidth) as string[];
  pdf.text(titleLines, MARGIN, 32);

  pdf.setTextColor(INK).setFont('helvetica', 'normal').setFontSize(10);
  const detailLines = pdf.splitTextToSize(toPrintableText(details.join('\n')), textWidth) as string[];
  const detailsTop = 32 + titleLines.length * 8;
  pdf.text(detailLines, MARGIN, detailsTop, { lineHeightFactor: 1.5 });

  let tableBottom = 0;
  const { head, totals } = scheduleColumns(quote);
  autoTable(pdf, {
    startY: detailsTop + detailLines.length * 5.4 + 4,
    margin: { top: 24, bottom: 20, left: MARGIN, right: MARGIN },
    head: [head],
    body: quote.installments.map(toRow),
    foot: [totals],
    showFoot: 'lastPage',
    footStyles: { fillColor: FIELD, textColor: INK, fontStyle: 'bold' },
    theme: 'striped',
    styles: { fontSize: 9, textColor: INK },
    headStyles: { fillColor: NAVY, textColor: '#ffffff' },
    alternateRowStyles: { fillColor: FIELD },
    didDrawPage: ({ cursor }) => {
      tableBottom = cursor?.y ?? 0;
    },
  });

  pdf.setFontSize(9);
  const disclaimerLines = pdf.splitTextToSize(disclaimer, textWidth) as string[];
  if (tableBottom + 10 + disclaimerLines.length * 4.5 > pageHeight - 20) {
    pdf.addPage();
    tableBottom = 18;
  }
  pdf.text(disclaimerLines, MARGIN, tableBottom + 10, { lineHeightFactor: 1.4 });

  const signatureSpots = signers.length > 0 ? drawSignaturePage(pdf, signers.map(toPrintableText)) : [];

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page).setFontSize(9).setTextColor(NAVY).setFont('helvetica', 'bold');
    pdf.text(`YUNTOX  ·  ${banner}`, MARGIN, 16);
    pdf.setFont('helvetica', 'normal').text(`Página ${page} de ${pageCount}`, MARGIN, pageHeight - 10);
  }
  return { pdf, signatureSpots };
}
