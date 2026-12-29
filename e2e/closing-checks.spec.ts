import { expect, test, type Page } from '@playwright/test';
import {
  brokenWords,
  calculate,
  expectAccessible,
  expectNoHorizontalScroll,
  FICTITIOUS_PDF,
  payService,
  press,
  signIn,
  signWithDigid,
} from './support';
import { accept, heading, main, name, openAs, OTHER, OWNER, share } from './two-accounts';

test('a link already answered says so to who answered, and lets a party sign in', async ({ page }) => {
  const { path, folio } = await share(page);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await press(page, 'Solicitar ajustes');
  await press(page, 'Sí, solicitar ajustes');
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));

  await page.goto(path);
  await expect(heading(page, 'Ya respondiste esta propuesta')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Ver el acuerdo' })).toBeVisible();

  await page.context().clearCookies();
  await page.reload();
  await expect(heading(page, 'Esta liga ya se respondió o se cerró')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Ya tengo cuenta' })).toHaveAttribute(
    'href',
    `/login?next=${encodeURIComponent(path)}`,
  );
  await expect(page.locator('body')).not.toContainText(folio);
});

test('asking for adjustments does not mark the guarantor or the pledge as wrong', async ({ page }) => {
  const { path } = await share(page, ['Aval - Obligado solidario', 'Garantía prendaria']);
  await openAs(page, OTHER, path);
  await press(page, 'Solicitar ajustes');
  await expect(main(page).locator('[aria-invalid="true"]')).toHaveCount(1);
  await expect(main(page).getByText('Escribe tu nombre.')).toBeVisible();
});

test('an empty simulator says once what amount to write', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/simulator');
  await calculate(page);
  await expect(page.getByLabel('Monto del préstamo')).toBeFocused();
  await expect(page.getByText('Escribe un monto de $200 a $300,000.')).toHaveCount(1);
});

test('the document controls have enough contrast and the way back is 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { path, folio } = await share(page, ['INE o pasaporte', 'Comprobante de domicilio']);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await press(page, 'Solicitar ajustes');
  const back = await page.getByRole('dialog').getByRole('button', { name: 'Volver' }).boundingBox();
  expect(back?.height).toBeGreaterThanOrEqual(44);
  await press(page, 'Volver');
  await accept(page);
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));
  await expect(heading(page, 'Detalle del acuerdo')).toBeVisible();
  await expect(page).toHaveTitle(/.+/);
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Subir documentos' }).click();
  await press(page, 'Confirmar y continuar');
  await expect(page.getByRole('heading', { name: 'Sube tus documentos' })).toBeVisible();
  await expectAccessible(page);
  // With a file delivered there are more controls: view, replace and remove.
  await page.locator('input[aria-label^="Elegir archivo: "]').first().setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('button', { name: /^Ver / }).first()).toBeVisible();
  await expectAccessible(page);
  // The thumbnail is still drawn after the file is opened and closed, and the viewer passes too.
  await page.getByRole('button', { name: /^Ver / }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  const thumbnail = page.getByRole('button', { name: /^Ver / }).first();
  await expect(thumbnail.locator('canvas, img, iframe, object, svg').first()).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expectAccessible(page);
});

test('a single payment can be chosen at 360 px without moving sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/simulator');
  await expectNoHorizontalScroll(page);
  const box = await page.getByText('Un pago', { exact: true }).boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(360);
});

test('a shared link offers one way to create an account from 768 px', async ({ page }) => {
  const { path } = await share(page);
  await page.context().clearCookies();
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await expect(main(page).getByRole('link', { name: 'Crear cuenta' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Crear cuenta' })).toHaveCount(1);
  }
});

test('two tabs replacing the same document leave one stored copy', async ({ page, context }) => {
  const { path, folio } = await share(page, ['Comprobante de domicilio']);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await accept(page);
  await page.goto(`/agreements/${folio}/documents`);
  await press(page, 'Confirmar y continuar');
  const other = await context.newPage();
  await other.goto(page.url());
  const pick = 'input[aria-label="Elegir archivo: Comprobante de domicilio"]';
  await expect(other.locator(pick)).toBeAttached();
  await page.locator(pick).setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('button', { name: 'Ver Comprobante de domicilio' })).toBeVisible();
  await other.locator(pick).setInputFiles(FICTITIOUS_PDF);
  // Whichever tab loses, nothing that no agreement names stays behind.
  await expect.poll(() => storedFiles(page)).toBe(1);
});

/** How many files the browser keeps. */
const storedFiles = (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const opening = indexedDB.open('yuntox.documents');
        opening.onerror = () => reject(new Error('cannot open'));
        opening.onsuccess = () => {
          const [store] = opening.result.objectStoreNames;
          const counting = opening.result
            .transaction(store ?? '')
            .objectStore(store ?? '')
            .count();
          counting.onsuccess = () => {
            opening.result.close();
            resolve(counting.result);
          };
        };
      }),
  );

test('the role filter keeps its words whole at 360 px with text at 200%', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signIn(page);
  await page.goto('/agreements');
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expect(page.getByRole('radio', { name: 'Prestamista' })).toBeAttached();
  expect(await brokenWords(page.getByRole('group', { name: 'Mi participación' }))).toEqual([]);
});

test('the script policy blocks nothing while exporting, viewing a PDF and signing', async ({ page }) => {
  const blocked: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) blocked.push(message.text());
  });
  page.on('pageerror', ({ message }) => blocked.push(message));
  const { path, folio } = await share(page, ['Comprobante de domicilio', 'Pagaré mercantil digital']);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await accept(page);
  await page.goto(`/agreements/${folio}/documents`);
  await press(page, 'Confirmar y continuar');
  await page.locator('input[aria-label^="Elegir archivo: "]').first().setInputFiles(FICTITIOUS_PDF);
  await page.getByRole('button', { name: /^Ver / }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  await payService(page);
  const draft = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Pagaré mercantil digital' }).last().click();
  await draft;
  await signWithDigid(page);
  expect(blocked).toEqual([]);
});

test('the access pages are not stored and send no referrer', async ({ request }) => {
  for (const path of ['/login', '/register', '/recover', '/register/code']) {
    const headers = (await request.get(path)).headers();
    expect(headers['referrer-policy'], path).toBe('no-referrer');
    expect(headers['cache-control'], path).toContain('no-store');
    expect(headers['content-security-policy'], path).toContain("script-src 'self' 'unsafe-inline';");
  }
});
