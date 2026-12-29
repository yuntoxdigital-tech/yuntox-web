import { expect, test, type Page } from '@playwright/test';
import {
  acceptAsCounterparty,
  brokenWords,
  createDraft,
  expectNoHorizontalScroll,
  FICTITIOUS_PDF,
  press,
  share,
  signIn,
} from './support';

const main = (page: Page) => page.getByRole('main');
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const addressInput = (page: Page) => page.getByLabel('Elegir archivo: Comprobante de domicilio');

/** An accepted agreement with a promissory note: who lends pays, and stands in for who delivers. */
async function accepted(page: Page, extras: string[] = []): Promise<string> {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Pagaré mercantil digital').check();
  for (const extra of extras) await page.getByLabel(extra).check();
  await share(page);
  await acceptAsCounterparty(page);
  await expect(page.getByRole('link', { name: 'Subir documentos' })).toBeVisible();
  return new URL(page.url()).pathname.split('/')[2] ?? '';
}

async function openDocuments(page: Page, folio: string): Promise<void> {
  await page.goto(`/agreements/${folio}/documents`);
  await expect(title(page, 'Sube tus documentos')).toBeVisible();
}

const payLink = async (page: Page): Promise<string> =>
  (await page.getByRole('link', { name: 'Ir a pagar' }).getAttribute('href')) ?? '';

const storedFiles = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const opening = indexedDB.open('yuntox.documents');
        opening.onsuccess = () => {
          const database = opening.result;
          const counting = database.transaction('files').objectStore('files').count();
          counting.onsuccess = () => {
            database.close();
            resolve(counting.result);
          };
        };
      }),
  );

test('coming back from the provider asserts nothing, and stops waiting after two minutes', async ({
  page,
}) => {
  await accepted(page);
  const href = await payLink(page);
  await page.goto(`${href}?estado=rechazado`);
  await expect(main(page)).toContainText(
    'No terminaste el pago en esta página. Si ya pagaste, espera la confirmación.',
  );

  await page.clock.install();
  await page.goto(`${href}?estado=exito`);
  await expect(title(page, 'Estamos confirmando tu pago')).toBeVisible();
  await page.clock.fastForward('02:01');
  await expect(title(page, 'Formaliza tu acuerdo')).toBeVisible();
  await press(page, 'Volver a consultar');
  await expect(page.getByRole('button', { name: /^Continuar al pago/ })).toBeVisible();
});

test('a payment in process has one message, no way to repeat or cancel it, and can fail', async ({
  page,
}) => {
  const folio = await accepted(page);
  const href = await payLink(page);
  await page.goto(`${href}/checkout`);
  await press(page, 'Simular pago en proceso');
  await expect(title(page, 'Estamos confirmando tu pago')).toBeVisible();

  await page.goto(`/agreements/${folio}`);
  await expect(main(page).getByText('Estamos confirmando tu pago')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Continuar a formalización' })).toHaveCount(0);
  await expect(main(page)).not.toContainText(/cancela/i);

  await page.goto(`${href}/checkout`);
  await expect(page.getByRole('button', { name: 'Simular pago aprobado' })).toBeVisible();
  await press(page, 'Simular pago rechazado');
  await expect(title(page, 'Formaliza tu acuerdo')).toBeVisible();
});

test('a paid or cancelled agreement shows no total and no way to pay, only the way out', async ({
  page,
  context,
}) => {
  const folio = await accepted(page);
  const href = await payLink(page);
  await page.goto(href);
  await expect(main(page)).toContainText('Lo que incluye');
  await expect(main(page)).toContainText('Tarjeta de crédito o débito');
  await expect(main(page)).not.toContainText(/SPEI|OXXO|NOM-151/);
  await page.getByRole('button', { name: /^Continuar al pago/ }).click();
  await press(page, 'Simular pago aprobado');
  await expect(title(page, 'Recibimos tu pago')).toBeVisible();
  await expect(main(page)).not.toContainText('$');
  await expect(page.getByRole('link', { name: 'Ir a mi acuerdo' })).toHaveAttribute(
    'href',
    `/agreements/${folio}`,
  );
  // A used link opened again says so.
  await page.goto(href);
  await expect(title(page, 'Este acuerdo ya está pagado')).toBeVisible();
  await context.clearCookies();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Entrar' }).last()).toHaveAttribute('href', /login\?next=/);
});

test('going back to a page kept in memory frees the pay button', async ({ page }) => {
  await accepted(page);
  await page.goto(await payLink(page));
  // The browser stays where it is, as when the page is restored from memory.
  await page.route('**/checkout', (route) => route.fulfill({ status: 204 }));
  const pay = page.getByRole('button', { name: /^Continuar al pago/ });
  await pay.click();
  await expect(pay).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(pay).toBeEnabled();
});

test('a badly encoded payment link does not exist', async ({ request }) => {
  for (const path of ['/pay/%E0%A4%A', '/pay/%E0%A4%A/checkout'])
    expect((await request.get(path)).status()).toBe(404);
});

test('the pages limit what they connect to, show, frame and submit', async ({ request }) => {
  const policy = (await request.get('/')).headers()['content-security-policy'] ?? '';
  for (const rule of [
    "connect-src 'self'",
    "img-src 'self' blob: data:",
    "frame-src 'self' blob:",
    "form-action 'self'",
  ])
    expect(policy).toContain(rule);
  expect(policy).not.toContain('*');
});

test('a file is downloaded by its requirement and no copy is left behind', async ({ page }) => {
  const folio = await accepted(page, ['Referencias personales']);
  await openDocuments(page, folio);
  await addressInput(page).setInputFiles({ ...FICTITIOUS_PDF, name: 'recibo\u{202E}fdp.pdf' });
  await expect(main(page).getByText('recibofdp.pdf', { exact: true })).toBeVisible();
  // One compact row: the picker is gone and replacing is the secondary action.
  await expect(addressInput(page)).toHaveCount(0);
  await expect(page.getByLabel('Reemplazar: Comprobante de domicilio')).toBeAttached();
  await page.getByRole('button', { name: 'Ver Comprobante de domicilio' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Descargar' })).toHaveAttribute(
    'download',
    'Comprobante de domicilio.pdf',
  );
  await page.keyboard.press('Escape');
  expect(await storedFiles(page)).toBe(1);
  // In the demo who reviews also delivers: still one main action on the screen.
  await expect(main(page).locator('a.bg-primary, button.bg-primary')).toHaveText(['Continuar']);

  await press(page, 'Rechazar');
  await page.getByLabel('Motivo del rechazo').fill('No se lee.');
  await press(page, 'Sí, rechazar');
  await expect(main(page).getByText('No se lee.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Comprobante de domicilio' })).toBeFocused();
  await expect.poll(() => storedFiles(page)).toBe(0);
});

test('leaving or cancelling while a file travels asks first', async ({ page }) => {
  const folio = await accepted(page);
  await openDocuments(page, folio);
  // The demo transfer lasts about a second: held still so that nothing depends on timing.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  await addressInput(page).setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('progressbar')).toBeVisible();
  const asked: string[] = [];
  page.on('dialog', (question) => {
    asked.push(question.message());
    void question.dismiss();
  });
  await page.getByRole('link', { name: 'Volver al acuerdo' }).click();
  expect(asked).toHaveLength(1);
  expect(page.url()).toContain('/documents');

  await press(page, 'Cancelar carga');
  await press(page, 'Sí, cancelar la carga');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(page.getByRole('heading', { name: 'Comprobante de domicilio' })).toBeFocused();
});

test('without the authorization the control is disabled and says why', async ({ page }) => {
  const folio = await accepted(page);
  await page.evaluate(() => {
    const key = 'yuntox.consent.5500000000';
    const records = JSON.parse(localStorage.getItem(key) ?? '[]') as { document: string }[];
    localStorage.setItem(key, JSON.stringify(records.filter(({ document }) => document !== 'identity')));
  });
  await openDocuments(page, folio);
  await expect(addressInput(page)).toBeDisabled();
  await expect(main(page)).toContainText('primero autoriza el uso de tus datos de identidad');
  await press(page, 'Autorizar');
  const box = page.getByLabel('Autorizo expresamente el tratamiento de mis datos de identidad.');
  await expect(box).toBeFocused();
  // The box gives way to the line that says it was given, so it is never seen checked.
  await box.click();
  await expect(addressInput(page)).toBeEnabled();
  await expect(page.locator('[data-consent-summary]')).toBeFocused();

  // Withdrawing says what goes and what stays, and leaves the focus on the box.
  await page.locator('[data-consent-summary]').click();
  await press(page, 'Retirar mi autorización');
  await expect(page.getByRole('dialog')).toContainText('los documentos y las referencias que entregaste');
  await expect(page.getByRole('dialog')).toContainText('Se conservan los acuerdos ya formalizados');
  await press(page, 'Retirar y borrar mis datos');
  await expect(box).toBeFocused();
});

test('withdrawing with a document delivered stays on the documents, to authorize again', async ({ page }) => {
  const folio = await accepted(page);
  await openDocuments(page, folio);
  await addressInput(page).setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('button', { name: 'Ver Comprobante de domicilio' })).toBeVisible();
  await page.locator('[data-consent-summary]').click();
  await press(page, 'Retirar mi autorización');
  await press(page, 'Retirar y borrar mis datos');
  await expect(
    page.getByLabel('Autorizo expresamente el tratamiento de mis datos de identidad.'),
  ).toBeFocused();
  await expect(title(page, 'Sube tus documentos')).toBeVisible();
  await expect(main(page)).toContainText('Pendiente');
  await expect(page.getByRole('button', { name: 'Ver Comprobante de domicilio' })).toHaveCount(0);
});

test('the documents screen starts with the first document and keeps one main action', async ({ page }) => {
  const folio = await accepted(page, ['Referencias personales']);
  // One list of what is asked for, and one main button in the detail.
  await expect(main(page).getByRole('region', { name: 'Lo solicitado para formalizar' })).toHaveCount(0);
  await page.goto(`/agreements/${folio}`);
  const primary = main(page).locator('a.bg-primary, button.bg-primary');
  await expect(primary).toHaveText(['Continuar a formalización']);
  await openDocuments(page, folio);
  await expect(main(page)).toContainText('Se verifica con DIGID al firmar');
  await expect(page.getByLabel('Nombre de la referencia 1')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Agregar referencias' })).toBeVisible();
  await expect(main(page).locator('a.bg-primary, button.bg-primary')).toHaveText(['Continuar']);
  await page.getByRole('button', { name: 'Agregar referencias' }).click();
  await expect(page.getByLabel('Nombre de la referencia 1')).toBeFocused();
});

test('at 360 px with large text no word is cut and long names fit', async ({ page }) => {
  const folio = await accepted(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await openDocuments(page, folio);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expectNoHorizontalScroll(page);
  expect(await brokenWords(main(page))).toEqual([]);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  await addressInput(page).setInputFiles({ ...FICTITIOUS_PDF, name: `${'comprobante'.repeat(8)}.pdf` });
  await expect(page.getByRole('progressbar')).toBeVisible();
  // The paused clock also holds the frames that the shared helper waits for.
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('who reviews with nothing delivered reads who is waited for', async ({ page }) => {
  const folio = await accepted(page);
  await page.evaluate(() => {
    const key = 'yuntox.agreements.v5.5500000000';
    const records = JSON.parse(localStorage.getItem(key) ?? '[]') as object[];
    // Somebody answered from another account, so there is no standing in for them.
    localStorage.setItem(
      key,
      JSON.stringify(records.map((record) => ({ ...record, responderName: 'Daniela' }))),
    );
  });
  await page.goto(`/agreements/${folio}/documents`);
  await expect(main(page)).toContainText('Falta que la otra persona suba sus documentos.');
});
