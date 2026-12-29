import { expect, test, type Page } from '@playwright/test';
import { digid } from './fake-digid';
import { CONTRACT, FOLIO, NOTE, openSignatures, prepare } from './signing-support';
import { fillSigners, payService, press } from './support';
import { accept, name, openAs, OTHER, OWNER, share } from './two-accounts';

/** Who borrows delivers every file that was asked for. */
async function deliver(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Subir documentos' }).first().click();
  await page.getByRole('button', { name: 'Confirmar y continuar' }).click();
  const inputs = page.locator('input[aria-label^="Elegir archivo: "]');
  await expect(inputs.first()).toBeAttached();
  const labels = await inputs.evaluateAll((all) => all.map((one) => one.getAttribute('aria-label') ?? ''));
  for (const label of labels) {
    await page.getByLabel(label, { exact: true }).setInputFiles({
      name: 'ficticio.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 ficticio'),
    });
    await expect(page.getByRole('button', { name: label.replace('Elegir archivo: ', 'Ver ') })).toBeVisible();
  }
}

/** Which documents there are, and what happens when DIGID or the browser get in the way. */
export function flowCases(): void {
  for (const [safeguard, shortName] of [
    [CONTRACT, 'contrato'],
    [NOTE, 'pagaré'],
  ] as const)
    test(`with only the ${shortName}, one document is signed`, async ({ page }) => {
      const { path, folio } = await share(page, [safeguard]);
      await openAs(page, OTHER, path);
      await name(page).fill('Daniela García');
      await accept(page);
      await openAs(page, OTHER, `/agreements/${folio}`);
      await deliver(page);
      await openAs(page, OWNER, `/agreements/${folio}/formalize`);
      await payService(page);
      await prepare(page);
      expect(digid.documents.map((one) => one.name)).toEqual([`YUNTOX-PRUEBA-${folio}-${shortName}`]);
      digid.signedCount = digid.names.length;
      await expect(page.getByRole('button', { name: 'Completar formalización' })).toBeEnabled({
        timeout: 8_000,
      });
    });

  test('a trust agreement never asks DIGID for anything', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (sent) => sent.url().includes('/api/signing') && asked.push(sent.url()));
    const { path, folio } = await share(page);
    await openAs(page, OTHER, path);
    await name(page).fill('Daniela García');
    await accept(page);
    for (const who of [OTHER, OWNER])
      for (const screen of ['', '/formalize']) {
        await openAs(page, who, `/agreements/${folio}${screen}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      }
    await expect(page.getByRole('button', { name: 'Preparar firma con DIGID' })).toHaveCount(0);
    expect(asked).toEqual([]);
    expect(digid.calls).toEqual([]);
  });

  test('a download that fails is explained and can be tried again', async ({ page }) => {
    await openSignatures(page);
    await prepare(page);
    digid.signedCount = digid.names.length;
    await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
    await page.route('**/package?**', (route) =>
      route.fulfill({ status: 502, contentType: 'application/json', body: '{}' }),
    );
    await press(page, 'Descargar contrato firmado');
    await expect(page.getByRole('listitem').filter({ hasText: 'No se pudo' })).toBeVisible();
    await page.unroute('**/package?**');
    const download = page.waitForEvent('download');
    await press(page, 'Descargar contrato firmado');
    await download;
  });

  test('two tabs preparing at once create one set of documents', async ({ page, context }) => {
    await openSignatures(page);
    const second = await context.newPage();
    await second.goto('/login');
    const session = await page.evaluate(() => Object.entries({ ...sessionStorage }) as [string, string][]);
    await second.evaluate((entries) => {
      for (const [key, value] of entries) sessionStorage.setItem(key, value);
    }, session);
    await second.goto(page.url());
    await fillSigners(page);
    await fillSigners(second);
    digid.delayMs = 1_500;
    await Promise.all([press(page, 'Preparar firma con DIGID'), press(second, 'Preparar firma con DIGID')]);
    for (const tab of [page, second])
      await expect(tab.getByRole('button', { name: /^Firmar documento/ }).first()).toBeVisible({
        timeout: 15_000,
      });
    expect(digid.documents).toHaveLength(2);
  });

  test('leaving while preparing leaves no document open', async ({ page }) => {
    await openSignatures(page);
    await fillSigners(page);
    digid.delayMs = 2_500;
    await press(page, 'Preparar firma con DIGID');
    // Reloads while DIGID is creating the first document.
    await expect.poll(() => digid.calls.some((path) => path.endsWith('create_doc'))).toBe(true);
    page.once('dialog', (warning) => void warning.accept());
    await page.reload();
    const settled = async () => {
      const saved = await page.evaluate((folio) => localStorage.getItem(`yuntox.signing.v4.${folio}`), FOLIO);
      return (
        saved !== null ||
        (digid.documents.length > 0 && digid.cancellations.length === digid.documents.length)
      );
    };
    await expect.poll(settled, { timeout: 15_000 }).toBe(true);
  });
}
