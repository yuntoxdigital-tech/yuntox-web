import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { calculate, createDraft, fillLoan, follow, press, seedExamples, share, signIn } from './support';
import { AVAL, fillSupport, startRequest } from './steps-support';

const STORE = 'yuntox.agreements.v5.5500000000';
const stored = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]') as Record<string, unknown>[], STORE);
const meter = (page: Page) => page.getByRole('meter', { name: 'Nivel de protección' });

test('speaks to the borrower, asks the name in the form and shows only the interest', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new?role=borrower');
  await expect(page.getByRole('heading', { name: 'Crear acuerdo — Pedir prestado' })).toBeVisible();
  await expect(page.getByText('Paso 1 de 3 · Condiciones')).toBeVisible();
  await fillLoan(page);
  await calculate(page);
  await expect(page.getByText('Escribe el nombre de la otra persona.')).toBeVisible();
  const result = page.getByRole('status').filter({ hasText: 'Interés del préstamo' });
  await expect(result).toContainText('$1,500.00 MXN');
  await expect(page.getByText('Total a liquidar')).toBeHidden();
  await press(page, 'Continuar al paso 2');
  await expect(page.getByLabel('Nombre del prestamista')).toBeFocused();
  // Writing the name does not throw the calculation away.
  await page.getByLabel('Nombre del prestamista').fill('Daniela');
  await expect(result).toBeVisible();
});

test('keeps the unsaved step after leaving and coming back', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await page.getByLabel('Voy a pedir prestado').check();
  await page.getByLabel('Calculadora financiera').check();
  await fillLoan(page, { 'Monto del préstamo': '55555' });
  await page.getByLabel('Nombre del prestamista').fill('Daniela');
  await follow(page, 'Inicio');
  await page.goto('/agreements/new');
  await expect(page.getByLabel('Voy a pedir prestado')).toBeChecked();
  await expect(page.getByLabel('Calculadora financiera')).toBeChecked();
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('55555');
  await expect(page.getByLabel('Nombre del prestamista')).toHaveValue('Daniela');
});

test('saves the suggested name as "Creado" and going back does not create another', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Modifica las condiciones' })).toBeVisible();
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue(/^10000/);
  await expect(page.getByLabel('Nombre del receptor del préstamo')).toHaveValue('Daniela García');
  await expect(page.getByLabel('Nombre del acuerdo (opcional)')).toHaveValue('Préstamo personal');
  await follow(page, 'Acuerdos');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('listitem')).toContainText('Creado');
  await expect(page.getByText('Borrador')).toHaveCount(0);
  // Starting another one on purpose is still possible, and begins empty.
  await page.goto('/agreements/new');
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('');
});

test('marks what a safeguard requires and fills 8 of 9 sections at most', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await expect(meter(page)).toHaveAttribute('aria-valuetext', 'Acuerdo de confianza: 0 de 9 secciones');
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
  await expect(page.getByText(/este acuerdo no lleva firma electrónica/)).toBeVisible();
  await expect(page.getByText('Costo del servicio')).toBeHidden();

  await page.getByLabel(AVAL).check();
  for (const label of ['Contrato de mutuo con interés', 'INE o pasaporte', 'Comprobante de domicilio']) {
    await expect(page.getByLabel(label)).toBeChecked();
    await expect(page.getByLabel(label)).toBeDisabled();
  }
  await expect(page.getByText('Requerido para el aval y la garantía')).toBeVisible();
  for (const label of ['Nombre completo del aval', 'WhatsApp del aval (10 dígitos)', 'Correo del aval'])
    await expect(page.getByLabel(label)).toBeDisabled();
  await expect(page.getByText('Daniela García llenará estos datos al aceptar.')).toBeVisible();
  await page.getByLabel(AVAL).uncheck();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);

  for (const label of ['Referencias personales', 'Pagaré mercantil digital', 'Garantía prendaria', AVAL])
    await page.getByLabel(label).check();
  await expect(meter(page)).toHaveAttribute('aria-valuetext', 'Protección Máxima: 8 de 9 secciones');
  await expect(meter(page).locator('[data-filled]')).toHaveCount(8);
  await expect(meter(page).locator('span')).toHaveCount(9);
  await page.mouse.wheel(0, 2000);
  await expect(meter(page)).toBeInViewport();

  // Going back to step 1 and returning keeps the choice.
  await follow(page, 'Regresar');
  await calculate(page);
  await press(page, 'Guardar cambios');
  await expect(meter(page)).toHaveAttribute('aria-valuenow', '8');
});

test('asks the borrower for the guarantor and the pledge', async ({ page }) => {
  await signIn(page);
  await startRequest(page);
  await page.getByLabel(AVAL).check();
  await page.getByLabel('Garantía prendaria').check();
  await press(page, 'Continuar al paso 3');
  await expect(page.getByLabel('Nombre completo del aval')).toBeFocused();
  await expect(page.getByText('Escribe un correo válido.')).toBeVisible();
  await expect(page.getByText('Escribe su valor aproximado.')).toBeVisible();
  await fillSupport(page);
  await press(page, 'Continuar al paso 3');
  await expect(page.getByRole('heading', { name: 'Revisa tu solicitud' })).toBeVisible();
  await expect(page.getByText('Motocicleta 2020')).toBeVisible();
  await expect(page.getByText(/no tiene validez jurídica ni certificado NOM-151/)).toBeVisible();
});

test('the review needs step 2, opens the table and shows the cost only to who starts', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  const folio = String((await stored(page))[0]?.folio);
  await page.goto(`/agreements/${folio}/review`);
  await expect(page.getByRole('heading', { name: '¿Qué nivel de seguridad necesitas?' })).toBeVisible();
  await page.getByLabel('Pagaré mercantil digital').check();
  await press(page, 'Continuar al paso 3');
  await expect(page.getByText('Costo del servicio')).toBeVisible();
  const rows = page.getByRole('table', { name: 'Tabla de pagos' }).locator('tbody tr');
  await expect(rows).toHaveCount(6);
  await press(page, 'Ver tabla completa (12 pagos)');
  await expect(rows).toHaveCount(12);
  await press(page, 'Ver menos');
  await expect(rows).toHaveCount(6);

  await press(page, 'Compartir propuesta');
  await press(page, 'Marcar como enviada');
  await follow(page, 'Abrir vista de la contraparte');
  await expect(page.getByRole('heading', { name: /te envió una propuesta de préstamo/ })).toBeVisible();
  await expect(page.getByText('Costo del servicio')).toBeHidden();
  await expect(page.getByText('$199.00')).toBeHidden();
});

test('the PDF of an agreement says nothing about the cost of the service', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await seedExamples(page);
  await page.goto('/agreements/YTX-DEMO-00001');
  const download = page.waitForEvent('download');
  await page
    .getByRole('button', { name: /Contrato de mutuo/ })
    .first()
    .click();
  const content = await readFile(await (await download).path(), 'latin1');
  expect(content).toContain('Folio YTX-DEMO-00001');
  expect(content).not.toMatch(/Servicio de formaliza/);
});

test('corrects a shared proposal in three steps, marking what changed', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await follow(page, 'Abrir vista de la contraparte');
  await page.waitForURL(/\/counterparty$/);
  await press(page, 'Solicitar ajustes');
  await page.getByLabel(/¿Qué quieres cambiar/).fill('Prefiero 10 pagos.');
  await press(page, 'Sí, solicitar ajustes');
  await expect(page.getByText('«Prefiero 10 pagos.»')).toBeVisible();
  const [{ folio } = {}] = await stored(page);

  await follow(page, 'Modificar acuerdo');
  await expect(page.getByText('«Prefiero 10 pagos.»')).toBeVisible();
  const payments = page.getByLabel('¿Cuántos pagos?');
  const mark = page.getByText('Modificado', { exact: true });
  await expect(mark).toHaveCount(0);
  await payments.fill('10');
  await expect(mark).toHaveCount(1);
  await expect(payments).toHaveAccessibleDescription(/Modificado/);
  await payments.fill('12');
  await expect(mark).toHaveCount(0);
  await payments.fill('10');
  // Without calculating there is nothing to continue with.
  await expect(page.getByRole('button', { name: 'Continuar al paso 2' })).toBeHidden();
  await calculate(page);
  await expect(page.getByRole('status').getByText('Terminarías recibiendo')).toBeVisible();
  await press(page, 'Continuar al paso 2');
  await page.getByLabel('Referencias personales').check();
  await expect(mark.filter({ visible: true })).toHaveCount(1);
  await press(page, 'Continuar al paso 3');
  // Nothing is saved until the end.
  expect((await stored(page))[0]).toMatchObject({ version: 1, status: 'adjustmentsRequested' });
  await press(page, 'Guardar y reenviar');
  await expect(page.getByRole('dialog', { name: 'Comparte tu propuesta' })).toBeVisible();
  await press(page, 'Marcar como enviada');

  await expect(page.getByText('Versión actual: 2.')).toBeVisible();
  await expect(page.getByText(/^Versión 2 · \d/)).toBeVisible();
  await expect(page.getByText(/^Versión 1 · \d/)).toBeVisible();
  await expect(page.getByText('«Prefiero 10 pagos.»')).toBeHidden();
  expect((await stored(page))[0]).toMatchObject({ folio, version: 2, status: 'sent' });
});

test('accepting an old version fails and shows the new one', async ({ page, context }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await follow(page, 'Abrir vista de la contraparte');
  await page.waitForURL(/\/counterparty$/);
  await press(page, 'Aceptar propuesta');
  await expect(page.getByRole('dialog')).toContainText('Aceptas la versión 1');

  const owner = await context.newPage();
  await owner.goto(page.url().replace('/counterparty', '/edit'));
  await owner.getByLabel('Interés total en pesos').fill('1200');
  await calculate(owner);
  await press(owner, 'Continuar al paso 2');
  await press(owner, 'Continuar al paso 3');
  await press(owner, 'Guardar y reenviar');
  await expect(owner.getByRole('dialog', { name: 'Comparte tu propuesta' })).toBeVisible();

  await press(page, 'Sí, acepto la propuesta');
  await expect(page.getByText('Las condiciones cambiaron. Revisa la versión actual.')).toBeVisible();
  await expect(page.getByText('Propuesta actualizada · V2')).toBeVisible();
  // The confirmation of the old version is gone, and the next one names the new version.
  await expect(page.getByRole('dialog')).toBeHidden();
  await press(page, 'Aceptar propuesta');
  await expect(page.getByRole('dialog')).toContainText('Aceptas la versión 2');
  expect((await stored(page))[0]).toMatchObject({ status: 'sent', version: 2 });
});

test('reads what was saved before, and only who started can change it', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  const write = (changes: Record<string, unknown>) =>
    page.evaluate(
      ([key, extra]) => {
        const [first] = JSON.parse(localStorage.getItem(key as string) ?? '[]') as object[];
        const old: Record<string, unknown> = { ...first };
        delete old.isInitiator;
        localStorage.setItem(key as string, JSON.stringify([{ ...old, ...(extra as object) }]));
      },
      [STORE, changes] as const,
    );
  await write({});
  await page.reload();
  await expect(page.getByRole('link', { name: 'Modificar acuerdo' })).toBeVisible();
  await write({ isInitiator: false });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Préstamo personal' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Modificar acuerdo' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cancelar acuerdo' })).toBeHidden();
  await expect(page.getByText('Costo del servicio')).toBeHidden();
});
