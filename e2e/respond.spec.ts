import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  calculate,
  expectAccessible,
  expectNoHorizontalScroll,
  follow,
  press,
  seedConsent,
} from './support';
import {
  accept,
  dialog,
  heading,
  main,
  markSent,
  name,
  openAs,
  OTHER,
  OWNER,
  share,
  switchTo,
  THIRD,
} from './two-accounts';

async function expectNotice(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: /^Avisos: 1 sin leer/ }).click();
  await expect(heading(page, 'Avisos')).toBeVisible();
  await expect(main(page).getByRole('listitem')).toHaveCount(1);
  await expect(main(page).getByRole('listitem')).toContainText(title);
}

test('the other account accepts, and who started reads the name and the notice', async ({ page }) => {
  const { path, folio } = await share(page);
  await openAs(page, OTHER, path);
  await expect(heading(page, 'Ana Ejemplo te envió una propuesta de préstamo')).toBeVisible();
  await expect(main(page)).toContainText('entre personas que ya se conocen');
  await expect(main(page)).not.toContainText('Costo del servicio');

  // Without a name nothing is asked to be confirmed.
  await press(page, 'Aceptar propuesta');
  await expect(main(page).getByText('Escribe tu nombre.')).toBeVisible();
  await expect(dialog(page)).toBeHidden();
  await name(page).fill('Daniela Ficticia');
  await accept(page);

  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));
  await expect(page.getByText(/¡Aceptaste la propuesta!/)).toBeVisible();
  await expect(main(page)).toContainText('Tu participación: Prestatario · Contraparte: Ana Ejemplo');
  await expect(main(page)).not.toContainText('Costo del servicio');
  await expect(page.getByRole('button', { name: 'Cancelar acuerdo' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Modificar acuerdo' })).toHaveCount(0);
  // Whoever answered gets no notice about its own answer.
  await expect(page.getByRole('link', { name: 'Avisos', exact: true })).toBeVisible();

  await openAs(page, OWNER, '/home');
  await expectNotice(page, 'Propuesta aceptada');
  await main(page)
    .getByRole('link', { name: /Propuesta aceptada/ })
    .click();
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}/result$`));
  await expect(main(page)).toContainText('Daniela Ficticia aceptó tu propuesta');
  await follow(page, 'Ver detalle del acuerdo');
  await expect(main(page)).toContainText('Respondió desde su cuenta: Daniela Ficticia');
  await expect(main(page)).not.toContainText('Ayuda de demostración');
  // Read once opened, and nothing is listed twice.
  await page.getByRole('link', { name: 'Avisos', exact: true }).click();
  await expect(main(page).getByRole('listitem')).toHaveCount(1);
  await expect(main(page).getByRole('button', { name: 'Marcar todos como leídos' })).toBeDisabled();
  await main(page).getByRole('radio', { name: 'No leídos' }).check();
  await expect(main(page)).toContainText('No tienes avisos sin leer');

  // Who started can undo it: nothing was paid.
  await page.goto(`/agreements/${folio}`);
  await press(page, 'Cancelar acuerdo');
  await press(page, 'Sí, cancelar');
  await expect(page.getByRole('heading', { name: /Cancelaste el acuerdo/ })).toBeVisible();
  await openAs(page, OTHER, '/notifications');
  await expect(main(page).getByRole('listitem')).toContainText('Propuesta cancelada');
  await expect(main(page).getByRole('listitem')).toContainText('El prestamista canceló');
});

test('adjustments with a comment, then a new version answered from the list', async ({ page }) => {
  const { path, folio } = await share(page);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await press(page, 'Solicitar ajustes');
  await expect(page.getByLabel(/¿Qué quieres cambiar/)).toHaveAttribute('maxlength', '300');
  await press(page, 'Volver');
  await expect(dialog(page)).toBeHidden();
  await press(page, 'Solicitar ajustes');
  await page.getByLabel(/¿Qué quieres cambiar/).fill('Prefiero 10 pagos.');
  await press(page, 'Sí, solicitar ajustes');
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));

  await openAs(page, OWNER, '/notifications');
  await main(page)
    .getByRole('link', { name: /Ajustes solicitados/ })
    .click();
  await expect(main(page)).toContainText('«Prefiero 10 pagos.»');
  await follow(page, 'Modificar propuesta');
  await page.getByLabel('Interés total en pesos').fill('1200');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Guardar y reenviar');
  // One link per agreement, which shows the version in force.
  await expect(dialog(page).locator('[data-share-url]')).toContainText(path);
  await markSent(page);

  await openAs(page, OTHER, path);
  await expect(main(page)).toContainText('Propuesta actualizada · V2');
  await expect(name(page)).toHaveValue('Daniela Ficticia');
  await answer(page, 'decline');
  await expect(page.getByText(/no se generaron registros negativos/i).first()).toBeVisible();

  await openAs(page, OWNER, '/notifications');
  await expect(main(page).getByRole('listitem')).toHaveCount(2);
  await press(page, 'Marcar todos como leídos');
  await expect(main(page)).toContainText('0 avisos sin leer');
  await main(page)
    .getByRole('link', { name: /Solicitud no aceptada/ })
    .click();
  await expect(heading(page, 'Solicitud no aceptada')).toBeVisible();
});

test('a third account and who started cannot answer', async ({ page }) => {
  const { path, folio } = await share(page);
  await page.goto(path);
  await expect(main(page)).toContainText('Esta es tu propia liga');
  await expect(main(page).getByRole('button', { name: /Aceptar|Solicitar ajustes|Rechazar/ })).toHaveCount(0);

  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await answer(page, 'adjust');
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));

  await openAs(page, THIRD, path);
  await expect(heading(page, 'Esta liga no es válida')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(folio);
  await page.goto(`/agreements/${folio}`);
  await expect(heading(page, 'No encontramos este acuerdo')).toBeVisible();
  await page.goto(`/agreements/${folio}/counterparty`);
  await expect(heading(page, 'No encontramos este acuerdo')).toBeVisible();
  await page.goto('/agreements');
  await expect(page.locator('body')).not.toContainText(folio);
  await page.goto('/notifications');
  await expect(main(page)).toContainText('No tienes avisos');
});

test('an answer to a version that changed meanwhile shows the new one', async ({ page, context }) => {
  const { path, folio } = await share(page);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await press(page, 'Rechazar');

  // The other tab is the owner, who corrects it while the confirmation is open.
  const owner = await context.newPage();
  const profile = await page.evaluate((key) => sessionStorage.getItem(key), `yuntox.profile.${OWNER}`);
  await owner.addInitScript(([key, value]) => value && sessionStorage.setItem(key, value), [
    `yuntox.profile.${OWNER}`,
    profile,
  ] as const);
  await owner.goto('/login');
  await switchTo(owner, OWNER);
  await owner.goto(`/agreements/${folio}/edit`);
  await owner.getByLabel('Interés total en pesos').fill('1200');
  await calculate(owner);
  await press(owner, 'Continuar al paso 2');
  await press(owner, 'Continuar al paso 3');
  await press(owner, 'Guardar y reenviar');
  await expect(owner.getByRole('dialog')).toBeVisible();
  await owner.close();
  await switchTo(page, OTHER);

  await press(page, 'Sí, rechazar');
  // The same link now shows the new terms, to be read before answering.
  await expect(page.getByText('Las condiciones cambiaron. Revisa la versión actual.')).toBeVisible();
  await expect(main(page)).toContainText('Propuesta actualizada · V2');
  await expect(main(page)).toContainText('$11,200.00');
  await expect(page.getByRole('button', { name: 'Aceptar propuesta' })).toBeVisible();
});

test('a borrower writes the guarantor and the pledge it was asked for', async ({ page }) => {
  const { path, folio } = await share(page, [
    'Contrato de mutuo con interés',
    'Aval - Obligado solidario',
    'Garantía prendaria',
  ]);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await press(page, 'Aceptar propuesta');
  await expect(dialog(page)).toBeHidden();
  await page.getByLabel('Nombre completo del aval').fill('Persona Aval');
  await page.getByLabel('WhatsApp del aval (10 dígitos)').fill('5500000001');
  await page.getByLabel('Correo del aval').fill('aval@example.com');
  await page.getByLabel('Describe el bien que dejas en garantía').fill('Motocicleta 2020');
  await page.getByLabel('Valor aproximado del bien').fill('25000');
  await accept(page);
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));
  await expect(main(page)).toContainText('Persona Aval');

  await openAs(page, OWNER, `/agreements/${folio}`);
  await expect(main(page)).toContainText('Motocicleta 2020');
});

test('a notice opens its screen after signing in', async ({ page }) => {
  const { path, folio } = await share(page);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await answer(page, 'adjust');
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));
  await page.context().clearCookies();
  await page.goto(`/agreements/${folio}/result`);
  await expect(page).toHaveURL(/\/login\?next=/);
  await seedConsent(page);
  await page.getByLabel('Número de celular').fill(OWNER);
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo2026!');
  await press(page, 'Iniciar sesión');
  await expect(heading(page, 'Ajustes solicitados')).toBeVisible();
});

for (const [width, rootSize] of [
  [360, '100%'],
  [390, '100%'],
  [1440, '100%'],
  [360, '200%'],
] as const) {
  test(`answering and the notices fit ${width} px with text at ${rootSize}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 800 });
    const check = async () => {
      await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
      // A screen just navigated to has no title for an instant.
      await expect(page).toHaveTitle(/YUNTOX/);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    };
    const { path } = await share(page, ['Contrato de mutuo con interés', 'Aval - Obligado solidario']);
    await openAs(page, OTHER, path);
    await expect(name(page)).toBeVisible();
    await check();
    await name(page).fill('Daniela Ficticia');
    await press(page, 'Solicitar ajustes');
    await expectAccessible(page);
    await expect(page.getByRole('button', { name: 'Sí, solicitar ajustes' })).toBeVisible();
    await press(page, 'Sí, solicitar ajustes');
    await expect(main(page).getByRole('region', { name: 'Historial' })).toBeVisible();
    await check();
    await switchTo(page, OWNER);
    await page.goto('/notifications');
    await expect(main(page).getByRole('listitem')).toHaveCount(1);
    await check();
  });
}
