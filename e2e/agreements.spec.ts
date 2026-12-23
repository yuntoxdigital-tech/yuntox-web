import { expect, test, type Page } from '@playwright/test';
import { signIn } from './support';

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const follow = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click();

async function createDraft(page: Page): Promise<void> {
  await page.goto('/agreements/new');
  await press(page, 'Calcular');
  await page.getByLabel('Nombre de quien recibirá el préstamo').fill('Daniela García');
  await press(page, 'Continuar a respaldos');
  await expect(page.getByRole('heading', { name: '¿Qué respaldos necesitas?' })).toBeVisible();
}

async function share(page: Page): Promise<void> {
  await press(page, 'Continuar a la revisión');
  await press(page, 'Compartir propuesta');
  await press(page, 'Simular envío por WhatsApp');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
}

test('guest simulates, exports and keeps the simulation after signing in', async ({ page }) => {
  await page.goto('/simulator');
  await page.getByLabel('Monto del préstamo').fill('20000');
  await press(page, 'Calcular');
  await expect(page.getByText('$21,500.00')).toBeVisible();
  const download = page.waitForEvent('download');
  await press(page, 'Descargar PDF');
  expect((await download).suggestedFilename()).toBe('YUNTOX-simulacion.pdf');

  await press(page, 'Voy a pedir prestado');
  await press(page, 'Usar cuenta de prueba');
  await press(page, 'Iniciar sesión');
  await expect(page.getByLabel('Monto del préstamo')).toHaveValue('20000');
  await expect(page.getByLabel('Voy a pedir prestado')).toBeChecked();
});

test('simulator explains invalid data and hides an outdated result', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await press(page, 'Calcular');
  await expect(page.getByText('Total a liquidar')).toBeVisible();
  await page.getByLabel('¿Cuántos pagos?').fill('200');
  await expect(page.getByText('Total a liquidar')).toBeHidden();
  await page.getByLabel('Compuesto').check();
  await page.getByRole('textbox', { name: 'Tasa mensual' }).fill('10');
  await press(page, 'Calcular');
  await expect(page.getByText('la cuota no alcanza a cubrir el capital')).toBeVisible();
});

test('reinforced agreement goes from proposal to the first payment', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Pagaré mercantil digital').check();
  await expect(page.getByText('$199.00 MXN')).toBeVisible();
  await share(page);

  await follow(page, 'Abrir vista de la contraparte');
  await page.getByLabel(/Revisé las condiciones/).check();
  await press(page, 'Aceptar propuesta');
  await follow(page, 'Continuar a formalización');

  await expect(page.getByRole('button', { name: 'Simular pago' })).toBeDisabled();
  for (const document of ['INE o pasaporte', 'Comprobante de domicilio']) {
    const requirement = page.getByRole('listitem').filter({ hasText: document });
    await requirement.getByRole('button', { name: 'Adjuntar muestra' }).click();
    await requirement.getByRole('button', { name: 'Simular validación' }).click();
    await expect(requirement.getByText('Validado')).toBeVisible();
  }
  await press(page, 'Simular pago');
  await press(page, 'Prefiero simular las firmas');
  await page.getByRole('button', { name: 'Simular firma' }).first().click();
  await page.getByRole('button', { name: 'Simular firma' }).first().click();
  await press(page, 'Completar formalización');

  await press(page, 'Confirmar entrega del dinero');
  await press(page, 'Registrar cuota 1');
  await press(page, 'Sí, registrar');
  await expect(page.getByText('1 de 12 cuotas registradas')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 de 12 cuotas registradas')).toBeVisible();
});

test('adjustments keep the previous version', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await press(page, 'Solicitar ajustes');
  await follow(page, 'Modificar condiciones');
  await page.getByLabel('Interés total en pesos').fill('1200');
  await press(page, 'Calcular');
  await press(page, 'Revisar cambios y reenviar');
  await expect(page.getByRole('dialog').getByText('$11,200.00')).toBeVisible();
  await press(page, 'Reenviar propuesta');
  await expect(page.getByText('Versión actual: 2.')).toBeVisible();
  await expect(page.getByText(/Versión 1 · sustituida/)).toBeVisible();
});

test('examples can be filtered, searched and removed', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await press(page, 'Cargar ejemplos');
  await page.getByLabel(/^Con atraso/).check();
  await expect(page.getByRole('link', { name: /Reparación de vehículo/ })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^Con atraso/)).toBeChecked();
  await page.getByLabel(/^Todos/).check();
  await page.getByLabel('Buscar').pressSequentially('andrea');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await page.getByLabel('Buscar').fill('');
  await press(page, 'Quitar ejemplos');
  await expect(page.getByText('Aún no tienes acuerdos como prestamista')).toBeVisible();
});

test('never sends terms that changed in another tab', async ({ page, context }) => {
  await signIn(page);
  await createDraft(page);
  await press(page, 'Continuar a la revisión');
  await expect(page.getByRole('heading', { name: 'Revisa tu propuesta' })).toBeVisible();

  const otherTab = await context.newPage();
  await otherTab.goto(page.url().replace('/review', '/edit'));
  await otherTab.getByLabel('Monto del préstamo').fill('99000');
  await press(otherTab, 'Calcular');
  await press(otherTab, 'Guardar cambios');
  await expect(otherTab.getByRole('heading', { name: 'Revisa tu propuesta' })).toBeVisible();

  await press(page, 'Compartir propuesta');
  await press(page, 'Simular envío por WhatsApp');
  await expect(page.getByText('Las condiciones cambiaron. Revisa la versión actual.')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('$99,000.00')).toBeVisible();
});

test('a double click creates one agreement', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await press(page, 'Calcular');
  await page.getByLabel('Nombre de quien recibirá el préstamo').fill('Daniela García');
  await page.getByRole('button', { name: 'Continuar a respaldos' }).dblclick();
  await expect(page.getByRole('heading', { name: '¿Qué respaldos necesitas?' })).toBeVisible();
  await page.goto('/agreements');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
});

test('keeps what was typed when the calculator or the loan changes', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await page.getByLabel('Monto del préstamo').fill('77777');
  await page.getByLabel('Financiera: tasa mensual').check();
  await page.getByLabel('Compuesto').check();
  await press(page, 'Calcular');
  await page.getByLabel('Nombre de quien recibirá el préstamo').fill('Daniela');
  await page.getByLabel('Popular: interés en pesos').check();
  await expect(page.getByLabel('Monto del préstamo')).toHaveValue('77777');
  await press(page, 'Calcular');
  await expect(page.getByLabel('Nombre de quien recibirá el préstamo')).toHaveValue('Daniela');
  await expect(page.getByText('$79,277.00')).toBeVisible();
});

test('searches for "all" and offers to clear a search without results', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await press(page, 'Cargar ejemplos');
  const search = page.getByLabel('Buscar');
  await search.pressSequentially('allende');
  await expect(search).toHaveValue('allende');
  await press(page, 'Limpiar filtros');
  await expect(search).toHaveValue('');
  await expect(page.getByRole('link', { name: /Reparación de vehículo/ })).toBeVisible();
});

test('says so when the agreements cannot be read', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => localStorage.setItem('yuntox.agreements.v3.5500000000', '{broken'));
  await page.reload();
  await expect(page.getByText('No pudimos cargar tus acuerdos.')).toBeVisible();
  await expect(page.getByText('0 acuerdos activos')).toBeHidden();
});
