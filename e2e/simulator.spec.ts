import { expect, test } from '@playwright/test';
import { calculate, expectAccessible, expectNoHorizontalScroll, fillLoan, press } from './support';

for (const { button, role, name } of [
  { button: 'Voy a prestar', role: 'lender', name: 'Nombre del receptor del préstamo' },
  { button: 'Voy a pedir prestado', role: 'borrower', name: 'Nombre del prestamista' },
]) {
  test(`a guest who creates an account reaches step 1 with the calculation (${role})`, async ({ page }) => {
    await page.goto('/simulator');
    await fillLoan(page, { 'Monto del préstamo': '7777' });
    await calculate(page);
    await press(page, 'Quiero formalizar');
    await press(page, button);
    // The header of the simulator has its own link, which carries nowhere.
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
    await expect(page.getByRole('heading', { name: 'Crea tu cuenta' })).toBeVisible();
    await page.getByLabel('Número de celular').fill('5500000002');
    await page.getByLabel('Crea una contraseña').fill('Demo2026!');
    await page.getByLabel(/He leído y acepto/).check();
    await press(page, 'Continuar');
    await page.getByLabel('Código de verificación').fill('842915');
    await press(page, 'Verificar');
    await page.getByRole('link', { name: 'Continuar donde me quedé' }).click();
    await expect(page).toHaveURL(`/agreements/new?role=${role}&source=simulation`);
    await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('7777');
    await expect(page.getByLabel(button)).toBeChecked();
    await calculate(page);
    await expect(page.getByLabel(name)).toBeVisible();
  });
}

test('never follows an outside destination through the sign-up', async ({ page }) => {
  await page.goto('/register?next=//example.com');
  await expect(page.getByRole('link', { name: 'Iniciar sesión' }).last()).toHaveAttribute('href', '/login');
});

test('keeps a half-filled form while the tab is open', async ({ page }) => {
  await page.goto('/simulator');
  await page.getByLabel('Calculadora financiera').check();
  await page.getByLabel('Monto del préstamo', { exact: true }).fill('12500');
  await page.getByLabel('Semanal').check();
  await page.goto('/');
  await page.goto('/simulator');
  await expect(page.getByLabel('Calculadora financiera')).toBeChecked();
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('12500');
  await expect(page.getByRole('textbox', { name: '% de interés semanal' })).toBeVisible();
});

test('shows solved examples, moves the amount with the keyboard and explains the rate', async ({ page }) => {
  await page.goto('/simulator');
  await expect(page.getByText(/unos \$958\.33 por pago/)).toBeVisible();
  await expect(page.getByText(/cuota \$966\.33 · interés total \$1,596\.00/)).toBeVisible();
  const slider = page.getByRole('slider', { name: 'Ajustar monto con deslizador' });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('300');
  await page.getByLabel('Calculadora financiera').check();
  await page.getByLabel('Quincenal').check();
  await fillLoan(page, { '¿Cuántos pagos?': '12' });
  await page.getByRole('textbox', { name: '% de interés quincenal' }).fill('1');
  await expect(page.getByText(/Equivale a 2\.00% mensual.*menor al 3% mensual/)).toBeVisible();
});

test('lists the references with their source and returns to the form', async ({ page }) => {
  await page.goto('/simulator?type=financial');
  await page.setViewportSize({ width: 360, height: 800 });
  await fillLoan(page);
  for (const { title, check } of [
    { title: 'Referencias del mercado', check: 'Entre personas (plataformas)' },
    { title: 'Referencias legales', check: 'YUNTOX no presta dinero ni es una entidad financiera.' },
  ]) {
    await press(page, title);
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog.getByText(check, { exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
    await dialog.getByRole('button', { name: 'Entendido' }).click();
    await expect(page.getByRole('button', { name: title })).toBeFocused();
  }
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('10000');
});

for (const width of [360, 1440]) {
  test(`the schedule ends with its totals at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/simulator?type=financial');
    await page.getByLabel('Compuesto').check();
    await fillLoan(page, { '% de interés mensual': '1.33' });
    await calculate(page);
    const totals = page.getByRole('row', { name: /Totales/ });
    await expect(totals).toContainText('$10,885.43');
    await expect(totals).toContainText('$885.43');
    await expect(totals).toContainText('$10,000.00');
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });
}
