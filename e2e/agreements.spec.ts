import { expect, test, type Page } from '@playwright/test';
import { acceptAsCounterparty, createDraft, follow, press, share, signIn } from './support';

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

  await acceptAsCounterparty(page);

  await expect(page.getByRole('button', { name: 'Simular pago' })).toBeDisabled();
  for (const document of ['INE o pasaporte', 'Comprobante de domicilio']) {
    const requirement = page.getByRole('listitem').filter({ hasText: document });
    await requirement.getByRole('button', { name: 'Adjuntar muestra' }).click();
    await requirement.getByRole('button', { name: 'Simular validación' }).click();
    await expect(requirement.getByText('Validado', { exact: true })).toBeVisible();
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
  // The dialog leaves so the notice and the current terms can be read. Nothing was sent.
  const dialog = page.getByRole('dialog', { name: 'Comparte tu propuesta' });
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Revisa tu propuesta' })).toBeVisible();
  await press(page, 'Compartir propuesta');
  await expect(dialog.getByText('$99,000.00')).toBeVisible();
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
  await page.evaluate(() => localStorage.setItem('yuntox.agreements.v4.5500000000', '{broken'));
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
  await press(page, 'Solicitar ajustes');
  await follow(page, 'Modificar condiciones');
  await page.getByLabel('Interés total en pesos').fill('1200');
  await press(page, 'Calcular');
  await press(page, 'Revisar cambios y reenviar');
  await press(page, 'Reenviar propuesta');
  await expect(page.getByText('Versión actual: 2.')).toBeVisible();
  expect(await wrongMessages()).toEqual([]);
});

test('the guarantor is invited, accepts and signs', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Aval solidario').check();
  await share(page);
  await acceptAsCounterparty(page);
  for (let document = 0; document < 2; document += 1) {
    await page.getByRole('button', { name: 'Adjuntar muestra' }).first().click();
    await press(page, 'Simular validación');
    await expect(page.getByText('Validado', { exact: true })).toHaveCount(document + 1);
  }
  await expect(page.getByRole('button', { name: 'Invitar aval' })).toBeHidden();
  await press(page, 'Simular pago');
  await press(page, 'Invitar aval');
  await press(page, 'Simular aceptación');
  await press(page, 'Prefiero simular las firmas');
  for (let left = 3; left > 0; left -= 1) {
    await expect(page.getByRole('button', { name: 'Simular firma' })).toHaveCount(left);
    await page.getByRole('button', { name: 'Simular firma' }).first().click();
  }
  await press(page, 'Completar formalización');
  await expect(page.getByRole('button', { name: 'Confirmar entrega del dinero' })).toBeVisible();
});

test('a loan with a past date is late everywhere, even if nobody marked it', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements?role=guarantor');
  await press(page, 'Cargar ejemplos');
  await page.getByLabel('Con atraso (1)').check();
  await expect(page.getByRole('main').getByText('Hay un pago vencido')).toBeVisible();
  await page.getByRole('link', { name: /Compra de herramientas/ }).click();
  await expect(page.getByText('Hay una cuota con atraso.')).toBeVisible();
});

test('charges the real days until the first payment', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await page.getByLabel('¿Cuántos pagos?').fill('1');
  const start = await page.getByLabel('Inicio del préstamo').inputValue();
  const year = Number(start.slice(0, 4)) + 1;
  // Twelve months at 2% over $10,000.
  await page.getByLabel('Fecha del primer pago').fill(`${year}${start.slice(4)}`);
  await press(page, 'Calcular');
  await expect(page.getByRole('status').getByText('$12,400.00 MXN')).toBeVisible();
});

test('signing out deletes the agreements of this browser', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await press(page, 'Cargar ejemplos');
  await expect(page.getByRole('button', { name: 'Quitar ejemplos' })).toBeVisible();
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
