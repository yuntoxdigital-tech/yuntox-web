import { expect, test, type Locator, type Page } from '@playwright/test';
import { calculate, brokenWords, expectNoHorizontalScroll, fillLoan, press, signIn } from './support';

const amount = (page: Page) => page.getByLabel('Monto del préstamo', { exact: true });
// The helper also waits for the frame in which the added style reaches the layout.
async function setTextSize(page: Page, rootSize: string) {
  await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
  await expectNoHorizontalScroll(page);
}
const overflowOf = (locator: Locator) => locator.evaluate((node) => node.scrollWidth - node.clientWidth);
const tableBox = (page: Page) => page.getByRole('table', { name: 'Tabla de pagos' }).locator('..');

async function calculateFinancial(page: Page, changes: Parameters<typeof fillLoan>[1] = {}) {
  await page.goto('/simulator?type=financial');
  await fillLoan(page, changes);
  await calculate(page);
}

test('survives an enormous interval, also after reloading', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  await page.goto('/simulator?type=financial');
  await page.getByLabel('Personalizado').check();
  await page.getByLabel('¿Cada cuántos días?').fill('99999999');
  await expect(page.getByLabel('¿Cada cuántos días?')).toHaveValue('99999999');
  await page.reload();
  await expect(page.getByLabel('¿Cada cuántos días?')).toHaveValue('99999999');

  await signIn(page);
  await page.goto('/agreements/new');
  await page.getByLabel('Calculadora financiera').check();
  await page.getByLabel('Personalizado').check();
  await page.getByLabel('¿Cada cuántos días?').fill('99999999');
  await expect(page.getByRole('button', { name: 'Calcular' })).toBeVisible();
  expect(errors).toEqual([]);
});

for (const { width, height, rootSize } of [
  { width: 360, height: 800, rootSize: '100%' },
  { width: 1440, height: 900, rootSize: '100%' },
  { width: 360, height: 800, rootSize: '200%' },
]) {
  test(`legal notices and the close button stay in view at ${width}px, text ${rootSize}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/simulator?type=financial');
    await setTextSize(page, rootSize);
    for (const { title, notice } of [
      { title: 'Referencias legales', notice: /no es asesoría legal/ },
      { title: 'Referencias legales', notice: 'YUNTOX no presta dinero ni es una entidad financiera.' },
      { title: 'Referencias del mercado', notice: /solo de referencia/ },
    ]) {
      await press(page, title);
      const dialog = page.getByRole('dialog', { name: title });
      await expect(dialog.getByRole('button', { name: 'Entendido' })).toBeInViewport({ ratio: 1 });
      // With very large text the notices scroll with the content, so that there is room left to read.
      if (rootSize === '100%') await expect(dialog.getByText(notice)).toBeInViewport({ ratio: 1 });
      else {
        await dialog.getByText(notice).scrollIntoViewIfNeeded();
        await expect(dialog.getByRole('group', { name: 'Avisos' })).toBeInViewport();
      }
      const content = await dialog.locator('[data-dialog-body]').boundingBox();
      expect(content?.height).toBeGreaterThan(100);
      await dialog.getByRole('button', { name: 'Entendido' }).click();
    }
  });
}

test('does not break words in the cards and the dialog with large text at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/simulator');
  await setTextSize(page, '200%');
  expect(await brokenWords(page.getByRole('group', { name: 'Elige tu calculadora' }))).toEqual([]);
  await press(page, 'Referencias legales');
  expect(await brokenWords(page.getByRole('dialog').locator('h2'))).toEqual([]);
});

for (const width of [360, 1024]) {
  test(`does not break the words of the choices at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page);
    await page.goto('/simulator?type=financial');
    expect(await brokenWords(page.getByRole('group', { name: 'Elige tipo de interés' }))).toEqual([]);
    await page.goto('/agreements');
    expect(await brokenWords(page.getByRole('main').locator('label', { hasText: 'Prestamista' }))).toEqual(
      [],
    );
  });
}

test('shows the equivalence at once and exact', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await page.getByLabel('Semanal').check();
  await page.getByRole('textbox', { name: '% de interés semanal' }).fill('1');
  await expect(page.getByText('Equivale a 4.33% mensual (52.00% anual).')).toBeVisible();
});

test('keeps the calculator the person chose over the one in the address', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await page.getByLabel('Calculadora popular').check();
  await page.reload();
  await expect(page.getByLabel('Calculadora popular')).toBeChecked();
  await page.goto('/');
  await page.goBack();
  await expect(page.getByLabel('Calculadora popular')).toBeChecked();
});

for (const width of [1024, 1440]) {
  test(`the financial schedule has its six columns at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await calculateFinancial(page, { 'Monto del préstamo': '300000' });
    for (const name of ['N.º', 'Fecha', 'Pago', 'Interés', 'Capital', 'Saldo'])
      await expect(page.getByRole('columnheader', { name })).toBeVisible();
    expect(await overflowOf(tableBox(page))).toBeLessThanOrEqual(0);
  });
}

test('the schedule fits and takes the keyboard with large text at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await calculateFinancial(page);
  await setTextSize(page, '200%');
  expect(await overflowOf(tableBox(page))).toBeLessThanOrEqual(0);
  await expect(page.getByRole('region', { name: 'Tabla de pagos' })).toHaveAttribute('tabindex', '0');
});

test('speaks to the borrower in step 1', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new?role=borrower');
  await expect(page.getByText(/^Pides \$10,000/)).toBeVisible();
  await expect(page.getByText(/quieres ganar/)).toBeHidden();
});

for (const { path, button, field } of [
  { path: '/login', button: 'Iniciar sesión', field: 'Número de celular' },
  { path: '/register', button: 'Continuar', field: 'Número de celular' },
  { path: '/recover', button: 'Enviar código', field: 'Número de celular' },
]) {
  test(`an invalid form calls no service and takes the focus (${path})`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => {
      HTMLDialogElement.prototype.showModal = () => document.body.setAttribute('data-loader-shown', '');
    });
    await press(page, button);
    await expect(page.getByLabel(field)).toBeFocused();
    await expect(page.locator('body[data-loader-shown]')).toHaveCount(0);
  });
}

test('announces only the amount that is written', async ({ page }) => {
  await page.goto('/simulator');
  const slider = page.getByRole('slider', { name: 'Ajustar monto con deslizador' });
  await expect(slider).toHaveAttribute('aria-valuetext', 'Sin monto');
  await amount(page).fill('50');
  await expect(slider).toHaveAttribute('aria-valuetext', '$50.00');
});

test('keeps the destination while signed in and through password recovery', async ({ page }) => {
  await page.goto('/login?next=%2Fagreements%2Fnew%3Frole%3Dborrower');
  await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
  await expect(page.getByRole('heading', { name: 'Recupera tu acceso' })).toBeVisible();
  await page.getByLabel('Número de celular').fill('5500000000');
  await press(page, 'Enviar código');
  await page.getByLabel('Código de verificación').fill('482610');
  await press(page, 'Verificar');
  await page.getByLabel('Contraseña nueva').fill('Nueva2026!');
  await page.getByLabel('Confirma la contraseña').fill('Nueva2026!');
  await press(page, 'Guardar contraseña');
  await expect(page).toHaveURL('/login?next=%2Fagreements%2Fnew%3Frole%3Dborrower');

  await signIn(page);
  await page.goto('/login?next=%2Fprofile');
  await expect(page).toHaveURL('/profile');
});

test('counts the wait from the start of the loan, early or late', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await page.getByLabel('Inicio del préstamo').fill('2027-01-01');
  await page.getByLabel('Fecha del primer pago').fill('2027-03-01');
  await expect(page.getByText(/59 días después del inicio del préstamo; la espera no agrega/)).toBeVisible();
  await page.getByLabel('Fecha del primer pago').fill('2027-01-11');
  await expect(page.getByText(/10 días después del inicio.*interés de un periodo completo/)).toBeVisible();
});

test('mentions an outdated draft once, and hidden agreements wherever they are missed', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => {
    sessionStorage.setItem('yuntox.loan-draft', '{}');
    localStorage.setItem('yuntox.agreements.v4.5500000000', '[{"folio":"YTX-2026-00478"}]');
  });
  const hidden = page.getByText(/guardados con una versión anterior/);
  await page.goto('/agreements/new?source=simulation');
  await expect(page.getByText(/se hizo con una versión anterior/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/No encontramos los datos/)).toBeVisible();
  await page.goto('/home');
  await expect(hidden).toBeVisible();
  await page.goto('/agreements/YTX-2026-00478');
  await expect(hidden).toBeVisible();
});
