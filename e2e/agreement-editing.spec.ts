import { expect, test, type Page } from '@playwright/test';
import { AVAL, fillSupport, startRequest, stored } from './steps-support';
import { calculate, createDraft, fillLoan, follow, press, share, signIn } from './support';

const amount = (page: Page) => page.getByLabel('Monto del préstamo', { exact: true });

const rewrite = (page: Page, changes: Record<string, unknown>) =>
  page.evaluate((extra) => {
    const key = 'yuntox.agreements.v5.5500000000';
    const [first] = JSON.parse(localStorage.getItem(key) ?? '[]') as object[];
    localStorage.setItem(key, JSON.stringify([{ ...first, ...extra }]));
  }, changes);

test('who did not start the agreement sees no owner actions, messages or cost', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Pagaré mercantil digital').check();
  await press(page, 'Continuar al paso 3');
  await expect(page.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();
  const folio = String((await stored(page))[0]?.folio);
  const main = page.getByRole('main');

  for (const status of ['draft', 'sent', 'adjustmentsRequested', 'accepted', 'formalized']) {
    await rewrite(page, { status, isInitiator: false });
    await page.goto(`/agreements/${folio}`);
    await expect(page.getByRole('heading', { name: 'Préstamo personal' })).toBeVisible();
    await expect(main).not.toContainText(
      /Revisar y compartir|Reenviar acuerdo|Modificar acuerdo|solicitó ajustes|Costo del servicio|compártelas|el costo/,
    );
    if (status !== 'accepted' && status !== 'formalized') continue;
    await page.goto(`/agreements/${folio}/formalize`);
    // Once formalized there is no step left to open.
    const title = status === 'accepted' ? 'Formaliza tu acuerdo' : 'Este paso ya no está disponible';
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(main).not.toContainText(/Continuar sin cobro|\$199\.00|Total estimado/);
  }
});

for (const rootSize of ['100%', '200%']) {
  test(`keyboard focus is never behind the bottom bar, text ${rootSize}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await signIn(page);
    await startRequest(page);
    await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
    await page.getByLabel(AVAL).check();
    await page.getByLabel('Garantía prendaria').check();
    await page.getByLabel('INE o pasaporte').scrollIntoViewIfNeeded();
    await page.getByLabel('Referencias personales').focus();
    for (let step = 0; step < 9; step += 1) {
      await page.keyboard.press('Tab');
      const hidden = await page.evaluate(() => {
        const bar = document.querySelector('nav.fixed')?.getBoundingClientRect();
        const focused = document.activeElement;
        if (!bar || !focused || focused.closest('nav')) return 0;
        return Math.max(0, Math.ceil(focused.getBoundingClientRect().bottom - bar.top));
      });
      expect(hidden, `control ${step}`).toBe(0);
    }
  });
}

test('the meter does not stay on top when the screen is short for the text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await signIn(page);
  await createDraft(page);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await page.getByText('La tasa de interés es acordada').scrollIntoViewIfNeeded();
  await expect(page.getByRole('meter')).not.toBeInViewport();
});

test('says what the signature of the demo is worth, once and only when something is signed', async ({
  page,
}) => {
  await signIn(page);
  await createDraft(page);
  const legend = page.getByText('no tiene validez jurídica ni certificado NOM-151');
  await expect(legend).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText(/NOM-151|LGTOC/);
  await page.getByLabel('Pagaré mercantil digital').check();
  await expect(legend).toHaveCount(1);
  await expect(page.getByRole('main')).not.toContainText(/Certificado de firma|respaldo jurídico bajo|LGTOC/);
});

test('corrects the errors of the guarantor while typing and ends with the button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await startRequest(page);
  await page.getByLabel(AVAL).check();
  await press(page, 'Continuar al paso 3');
  await expect(page.getByText('Escribe un correo válido.')).toBeVisible();
  // The focus moves to the first error a frame later: typing before that would lose the text to it.
  await expect(page.getByLabel('Nombre completo del aval')).toBeFocused();
  await page.getByLabel('Correo del aval').fill('aval@example.com');
  await expect(page.getByText('Escribe un correo válido.')).toBeHidden();
  const field = await page.getByLabel('Correo del aval').boundingBox();
  const button = await page.getByRole('button', { name: 'Continuar al paso 3' }).boundingBox();
  expect(button?.y).toBeGreaterThan((field?.y ?? 0) + (field?.height ?? 0));
});

test('calculating an empty form goes to the name, the first error', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await calculate(page);
  await expect(page.getByText('Escribe el nombre de la otra persona.')).toBeVisible();
  await expect(page.getByLabel('Nombre del receptor del préstamo')).toBeFocused();
});

test('a reload or the back button does not lose the correction of a shared proposal', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await follow(page, 'Modificar acuerdo');
  await amount(page).fill('20000');
  await page.reload();
  await expect(amount(page)).toHaveValue('20000');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await page.getByLabel('Referencias personales').check();
  await page.reload();
  await expect(page.getByLabel('Referencias personales')).toBeChecked();
  await page.goBack();
  await expect(amount(page)).toHaveValue('20000');
  await page.goForward();
  await press(page, 'Continuar al paso 3');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Revisa los cambios' })).toBeVisible();
  await expect(page.getByText('$21,500.00').first()).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('Referencias personales')).toBeChecked();
  expect((await stored(page))[0]).toMatchObject({ version: 1 });
  await follow(page, 'Cancelar y mantener versión previa');
  await follow(page, 'Modificar acuerdo');
  await expect(amount(page)).toHaveValue(/^10000/);
});

test('shows what changes and what each version had', async ({ page }) => {
  await signIn(page);
  await startRequest(page);
  await page.getByLabel(AVAL).check();
  await page.getByLabel('Garantía prendaria').check();
  await fillSupport(page);
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir solicitud');
  await press(page, 'Marcar como enviada');
  await follow(page, 'Modificar acuerdo');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await page.getByLabel('Garantía prendaria').uncheck();
  await page.getByLabel('Referencias personales').check();
  await press(page, 'Continuar al paso 3');
  const changes = page
    .getByRole('region', { name: 'Cambios' })
    .or(page.locator('section', { hasText: 'Cambios' }));
  await expect(changes.first()).toContainText('Agregado: Referencias personales');
  await expect(changes.first()).toContainText('Quitado: Garantía prendaria');
  await expect(changes.first()).toContainText('sin el WhatsApp ni el correo del aval');
  await press(page, 'Guardar y reenviar');
  await press(page, 'Marcar como enviada');

  const first = page.getByRole('listitem').filter({ hasText: /^Versión 1 ·/ });
  await expect(first).toContainText('Garantía prendaria');
  await expect(first).toContainText('Motocicleta 2020 · $25,000.00');
  await expect(first).toContainText('Interés ordinario');
  await expect(page.getByRole('listitem').filter({ hasText: /^Versión 2 ·/ })).toContainText(
    'Referencias personales',
  );
  const [agreement] = await stored(page);
  expect(JSON.stringify(agreement?.revisions)).not.toMatch(/5500000001|aval@example/);
});

test('remembers that a saved version has not been sent again', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await follow(page, 'Modificar acuerdo');
  await fillLoan(page, { 'Monto del préstamo': '20000' });
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Guardar y reenviar');
  await expect(page.getByText('Falta reenviarla.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Falta reenviarla.')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('Versión actual: 2.')).toBeVisible();
  await expect(page.getByText('Falta reenviarla.')).toBeVisible();
  await press(page, 'Reenviar acuerdo');
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Falta reenviarla.')).toBeHidden();
});
