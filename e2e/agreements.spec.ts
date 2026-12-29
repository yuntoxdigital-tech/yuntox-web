import { expect, test, type Page } from '@playwright/test';
import {
  calculate,
  acceptAsCounterparty,
  deliverDocuments,
  payService,
  answer,
  createDraft,
  fillLoan,
  fillLogin,
  follow,
  press,
  seedExamples,
  share,
  signIn,
  signWithDigid,
} from './support';

test('guest simulates, exports and keeps the simulation after signing in', async ({ page }) => {
  await page.goto('/simulator');
  await fillLoan(page, { 'Monto del préstamo': '20000' });
  await calculate(page);
  await expect(page.getByText('$21,500.00 MXN')).toBeVisible();
  const download = page.waitForEvent('download');
  await press(page, 'Exportar PDF');
  expect((await download).suggestedFilename()).toBe('YUNTOX-simulacion.pdf');

  await press(page, 'Quiero formalizar');
  await press(page, 'Voy a pedir prestado');
  await fillLogin(page);
  await press(page, 'Iniciar sesión');
  await expect(page.getByLabel('Monto del préstamo')).toHaveValue('20000');
  await expect(page.getByLabel('Voy a pedir prestado')).toBeChecked();
});

test('simulator explains invalid data and hides an outdated result', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  // It starts empty and says what is missing.
  await expect(page.getByLabel('Monto del préstamo')).toHaveValue('');
  await calculate(page);
  await expect(page.getByText(/Escribe un porcentaje/)).toBeVisible();
  await fillLoan(page);
  await calculate(page);
  await expect(page.getByText('Total a liquidar')).toBeVisible();
  await page.getByLabel('¿Cuántos pagos?').fill('200');
  await expect(page.getByText('Total a liquidar')).toBeHidden();
  await page.getByLabel('Compuesto').check();
  await page.getByRole('textbox', { name: '% de interés mensual' }).fill('10');
  await calculate(page);
  await expect(page.getByText('la cuota no alcanza a cubrir el capital')).toBeVisible();
});

test('reinforced agreement goes from proposal to the first payment', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Pagaré mercantil digital').check();
  await expect(page.getByText('$199.00 MXN')).toBeVisible();
  await share(page);

  await acceptAsCounterparty(page);

  // With a promissory note DIGID verifies the identification, so no file is asked for it.
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Se verifica con DIGID al firmar' }),
  ).toContainText('INE o pasaporte');
  // Only offered once everything is done: the screen has one main action at a time.
  await expect(page.getByRole('button', { name: 'Completar formalización' })).toHaveCount(0);
  await deliverDocuments(page);
  await payService(page);
  await signWithDigid(page);
  await press(page, 'Completar formalización');

  await press(page, 'Registrar que confirmó haberlo recibido');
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
  await follow(page, 'Modificar acuerdo');
  await page.getByLabel('Interés total en pesos').fill('1200');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await expect(page.getByRole('definition').getByText('$11,200.00', { exact: true })).toBeVisible();
  await press(page, 'Guardar y reenviar');
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Versión actual: 2.')).toBeVisible();
  await expect(page.getByText(/^Versión 1 · \d/)).toBeVisible();
});

test('agreements can be filtered and searched', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await expect(page.getByText('Aún no tienes acuerdos como prestamista')).toBeVisible();
  await seedExamples(page);
  await page.getByLabel(/^Con atraso/).check();
  await expect(page.getByRole('link', { name: /Reparación de vehículo/ })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^Con atraso/)).toBeChecked();
  await page.getByLabel(/^Todos/).check();
  await page.getByLabel('Buscar').pressSequentially('andrea');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
});

test('never sends terms that changed in another tab', async ({ page, context }) => {
  await signIn(page);
  await createDraft(page);
  await press(page, 'Continuar al paso 3');
  await expect(page.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();

  const otherTab = await context.newPage();
  await otherTab.goto(page.url().replace('/review', '/edit'));
  await otherTab.getByLabel('Monto del préstamo').fill('99000');
  await calculate(otherTab);
  await press(otherTab, 'Guardar cambios');
  await press(otherTab, 'Continuar al paso 3');
  await expect(otherTab.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();

  await press(page, 'Compartir propuesta');
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Las condiciones cambiaron. Revisa la versión actual.')).toBeVisible();
  // The dialog leaves so the notice and the current terms can be read. Nothing was sent.
  const dialog = page.getByRole('dialog', { name: 'Comparte tu propuesta' });
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();
  await press(page, 'Compartir propuesta');
  await expect(dialog).toContainText('$99,000 MXN');
});

test('a double click creates one agreement', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await fillLoan(page);
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await page.getByRole('button', { name: 'Continuar al paso 2' }).dblclick();
  await expect(page.getByRole('heading', { name: '¿Qué nivel de seguridad necesitas?' })).toBeVisible();
  await page.goto('/agreements');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
});

test('keeps what was typed when the calculator or the loan changes', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await fillLoan(page, { 'Monto del préstamo': '77777' });
  await page.getByLabel('Calculadora financiera').check();
  await page.getByLabel('Compuesto').check();
  await page.getByRole('textbox', { name: '% de interés mensual' }).fill('2');
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela');
  await page.getByLabel('Calculadora popular').check();
  await expect(page.getByLabel('Monto del préstamo')).toHaveValue('77777');
  await calculate(page);
  await expect(page.getByLabel('Nombre del receptor del préstamo')).toHaveValue('Daniela');
  await expect(page.getByText('$79,277.00 MXN')).toBeVisible();
});

test('searches for "all" and offers to clear a search without results', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await seedExamples(page);
  const search = page.getByLabel('Buscar');
  await search.pressSequentially('allende');
  await expect(search).toHaveValue('allende');
  await press(page, 'Limpiar filtros');
  await expect(search).toHaveValue('');
  await expect(page.getByRole('link', { name: /Reparación de vehículo/ })).toBeVisible();
});

test('says so when the agreements cannot be read', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => localStorage.setItem('yuntox.agreements.v5.5500000000', '{broken'));
  await page.reload();
  await expect(page.getByText('No pudimos cargar tus acuerdos.')).toBeVisible();
  await expect(page.getByText('0 acuerdos activos')).toBeHidden();
});

/** Collects texts that show up even for an instant. */
async function watchFor(page: Page, ...texts: string[]): Promise<() => Promise<string[]>> {
  const seen = new Set<string>();
  const name = `report${Date.now()}`;
  await page.exposeFunction(name, (text: string) => seen.add(text) && undefined);
  await page.evaluate(
    ([report = '', ...wanted]) => {
      const notify = (window as unknown as Record<string, (text: string) => void>)[report];
      new MutationObserver(() => {
        for (const text of wanted) if (document.body.innerText.includes(text)) notify?.(text);
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    },
    [name, ...texts],
  );
  return async () => {
    // One more round trip, so reports on their way have arrived.
    await page.evaluate(() => new Promise(requestAnimationFrame));
    return [...seen];
  };
}

test('never shows a wrong message after a step that worked', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  // Slow pages leave the previous one visible for longer.
  await page.route(/_rsc=/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  const wrongMessages = await watchFor(
    page,
    'Este paso ya no está disponible',
    'No cambiaste ninguna condición',
  );
  await share(page);
  await follow(page, 'Abrir vista de la contraparte');
  await page.waitForURL(/\/counterparty$/);
  await answer(page, 'adjust');
  await follow(page, 'Modificar acuerdo');
  await page.getByLabel('Interés total en pesos').fill('1200');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Guardar y reenviar');
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Versión actual: 2.')).toBeVisible();
  expect(await wrongMessages()).toEqual([]);
});

test('a loan with a past date is late everywhere, even if nobody marked it', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements?role=guarantor');
  await seedExamples(page);
  await page.getByLabel('Con atraso (1)').check();
  await expect(page.getByRole('main').getByText(/Pago vencido: .+ MXN \(hace \d+ días?\)/)).toBeVisible();
  await page.getByRole('link', { name: /Compra de herramientas/ }).click();
  await expect(page.getByText('Hay una cuota con atraso.')).toBeVisible();
});

test('adds no interest for a late first payment, and says so', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await fillLoan(page, { '¿Cuántos pagos?': '2' });
  const start = await page.getByLabel('Inicio del préstamo').inputValue();
  const year = Number(start.slice(0, 4)) + 1;
  await page.getByLabel('Fecha del primer pago').fill(`${year}${start.slice(4)}`);
  await expect(page.getByText(/la espera no agrega interés/)).toBeVisible();
  await calculate(page);
  // Two periods at 2% over $10,000.
  await expect(page.getByRole('status').getByText('$10,400.00 MXN')).toBeVisible();
});

test('signing out deletes the agreements of this browser', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await seedExamples(page);
  await press(page, 'Cerrar sesión');
  await press(page, 'Volver');
  await press(page, 'Cerrar sesión');
  await press(page, 'Sí, cerrar sesión');
  await expect(page).toHaveURL('/');
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test('a complete profile cannot go back to a draft by accident', async ({ page }) => {
  await signIn(page);
  await page.goto('/profile');
  await expect(page.getByRole('button', { name: 'Guardar perfil' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar borrador' })).toBeHidden();
});
