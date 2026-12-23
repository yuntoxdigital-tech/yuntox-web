import type { Installment, LoanQuote } from '../domain/loan';
import { formatDate } from './dates';
import { formatMoney } from './money';

export interface SchedulePdf {
  filename: string;
  banner: string;
  title: string;
  details: string[];
  disclaimer: string;
  quote: LoanQuote;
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

/** Builds the document in the browser. The library is loaded only when someone exports. */
export async function downloadSchedulePdf({
  filename,
  banner,
  title,
  details,
  disclaimer,
  quote,
}: SchedulePdf) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF();
  const textWidth = pdf.internal.pageSize.getWidth() - MARGIN * 2;
  const pageHeight = pdf.internal.pageSize.getHeight();
  const hasSplit = quote.terms.interest.method !== 'fixed';

  pdf.setTextColor(NAVY).setFont('helvetica', 'bold').setFontSize(20);
  const titleLines = pdf.splitTextToSize(title, textWidth) as string[];
  pdf.text(titleLines, MARGIN, 32);

  pdf.setTextColor(INK).setFont('helvetica', 'normal').setFontSize(10);
  const detailLines = pdf.splitTextToSize(details.join('\n'), textWidth) as string[];
  const detailsTop = 32 + titleLines.length * 8;
  pdf.text(detailLines, MARGIN, detailsTop, { lineHeightFactor: 1.5 });

  let tableBottom = 0;
  autoTable(pdf, {
    startY: detailsTop + detailLines.length * 5.4 + 4,
    margin: { top: 24, bottom: 20, left: MARGIN, right: MARGIN },
    head: [['N.º', 'Fecha', 'Pago', ...(hasSplit ? ['Interés', 'Capital'] : []), 'Restante']],
    body: quote.installments.map(toRow),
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

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page).setFontSize(9).setTextColor(NAVY).setFont('helvetica', 'bold');
    pdf.text(`YUNTOX  ·  ${banner}`, MARGIN, 16);
    pdf.setFont('helvetica', 'normal').text(`Página ${page} de ${pageCount}`, MARGIN, pageHeight - 10);
  }
  pdf.save(filename);
}
