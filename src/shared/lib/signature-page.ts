import type { jsPDF } from 'jspdf';

/** Millimetres from the top left corner of the page. */
export interface SignatureSpot {
  page: number;
  left: number;
  top: number;
}

const LEFT = 14;
const FIRST_TOP = 50;
const ROW_HEIGHT = 60;
const SIGNATURE_HEIGHT = 32;
const LINE_WIDTH = 90;

/** One row per person: room for the signature, a line and the name. */
export function drawSignaturePage(pdf: jsPDF, signers: readonly string[]): SignatureSpot[] {
  pdf.addPage();
  pdf.setTextColor('#100b68').setFont('helvetica', 'bold').setFontSize(16).text('Firmas', LEFT, 34);
  pdf.setTextColor('#18182a').setFont('helvetica', 'normal').setFontSize(10);
  const page = pdf.getNumberOfPages();
  return signers.map((name, index) => {
    const top = FIRST_TOP + index * ROW_HEIGHT;
    const line = top + SIGNATURE_HEIGHT;
    pdf.line(LEFT, line, LEFT + LINE_WIDTH, line);
    pdf.text(name, LEFT, line + 6, { maxWidth: LINE_WIDTH });
    return { page, left: LEFT, top };
  });
}
