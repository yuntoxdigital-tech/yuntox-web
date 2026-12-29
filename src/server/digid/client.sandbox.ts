import { jsPDF } from 'jspdf';
import { expect, it } from 'vitest';
import { createDigidClient } from './client';
import { readDigidConfig } from './config';
import type { SignaturePlacement } from './models';

/** Real calls to DIGID's sandbox with fictional people. Run with `pnpm test:digid`. */
const PAGE = { pageWidth: 612, pageHeight: 792 };
const config = readDigidConfig();
const client = createDigidClient(config);

function buildPdf(): Blob {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
  pdf.text('PRUEBA YUNTOX: documento sin validez', 60, 80);
  pdf.text('Prestamista', 60, 640).text('Prestatario', 330, 640);
  return pdf.output('blob');
}

it('sends a document to two people and cancels it', { timeout: 60_000 }, async () => {
  expect(new URL(config.baseUrl).hostname, 'only the sandbox is allowed').toMatch(/^pruebas\./);
  await client.checkAccess();

  const run = Date.now();
  const names = [`Prestamista Prueba ${run}`, `Prestatario Prueba ${run}`];
  const placements: SignaturePlacement[] = [];
  for (const [index, name] of names.entries()) {
    const signatoryId = await client.createSignatory({ name, email: `prueba-${run}-${index}@example.com` });
    placements.push({ ...PAGE, signatoryId, signatoryName: name, page: 1, left: 60 + index * 270, top: 560 });
  }

  const documentId = await client.createDocument({
    name: `Prueba YUNTOX ${run}`,
    pdf: buildPdf(),
    requiresId: false,
  });
  await client.assignSignatories(
    documentId,
    placements.map(({ signatoryId }) => signatoryId),
  );
  await client.startSigning({ documentId, placements, isCertified: false, notify: false });

  const { signatories } = await client.getDocument(documentId);
  expect(signatories.map(({ id, hasSigned }) => [id, hasSigned])).toEqual(
    placements.map(({ signatoryId }) => [signatoryId, false]),
  );
  await expect(client.downloadSignedPackage(documentId)).rejects.toMatchObject({ code: 'rejected' });

  if (process.env.DIGID_KEEP_DOCUMENT) {
    process.stdout.write(
      `\nDocument ${documentId}\n${signatories.map(({ signUrl }) => signUrl).join('\n')}\n`,
    );
    return;
  }
  await client.cancelDocument(documentId);
  await expect(client.getDocument(documentId)).resolves.toMatchObject({ status: 'cancelled' });
  // The service relies on this answer to take a second cancellation as done.
  await expect(client.cancelDocument(documentId)).rejects.toMatchObject({ context: { status: 404 } });
});
