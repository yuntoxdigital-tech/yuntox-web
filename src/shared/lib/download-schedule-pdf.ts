import { createSchedulePdf, type SchedulePdf } from './schedule-pdf';

export async function downloadSchedulePdf(filename: string, document: SchedulePdf): Promise<void> {
  const { pdf } = await createSchedulePdf(document);
  pdf.save(filename);
}
