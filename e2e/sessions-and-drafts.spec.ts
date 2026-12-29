import { expect, test, type Page } from '@playwright/test';
import { openSecondTab } from './steps-support';
import { calculate, createDraft, fillLoan, follow, press, share, signIn, seedConsent } from './support';

const amount = (page: Page) => page.getByLabel('Monto del préstamo', { exact: true });
const name = (page: Page) => page.getByLabel('Nombre del receptor del préstamo');
const RESEND = 'Falta reenviarla.';

async function saveNewVersion(page: Page): Promise<void> {
  await follow(page, 'Modificar acuerdo');
  await fillLoan(page, { 'Monto del préstamo': '20000' });
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Guardar y reenviar');
  await expect(page.getByRole('dialog')).toContainText(RESEND);
}

test('a version pending to be sent can still be modified', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await saveNewVersion(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await follow(page, 'Modificar acuerdo');
  await expect(amount(page)).toHaveValue(/^20000/);
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('going forward does not save a version without the name of the other person', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await follow(page, 'Modificar acuerdo');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await page.goBack();
  await page.goBack();
  await name(page).fill('');
  await page.goForward();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Modifica las condiciones' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar y reenviar' })).toBeHidden();
});

test('seeing the newer version starts again from the first step', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await share(page);
  await follow(page, 'Modificar acuerdo');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  const other = await openSecondTab(page, page.url().replace(/\?.*$/, ''));
  await amount(other).fill('30000');
  await calculate(other);
  await press(other, 'Continuar al paso 2');
  await press(other, 'Continuar al paso 3');
  await press(other, 'Guardar y reenviar');
  await expect(other.getByRole('dialog')).toBeVisible();
  await press(page, 'Guardar y reenviar');
  await press(page, 'Ver la versión nueva');
  await expect(page).not.toHaveURL(/step=/);
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Regresar');
  await expect(page.getByRole('heading', { name: 'Modifica las condiciones' })).toBeVisible();
});

const drafts = (page: Page) =>
  page.evaluate(() => Object.keys(sessionStorage).filter((key) => /new-agreement|edit\.|profile/.test(key)));

test('signing out takes every tab out and leaves no personal data', async ({ page }) => {
  await signIn(page);
  const other = await openSecondTab(page, '/agreements/new');
  await name(other).fill('Persona Privada');
  await expect.poll(() => drafts(other)).not.toEqual([]);
  await press(page, 'Cerrar sesión');
  await press(page, 'Sí, cerrar sesión');
  await expect(other).toHaveURL('/');
  // The helper that opened the tab writes the profile again on every page it loads.
  await expect.poll(async () => (await drafts(other)).filter((key) => !key.includes('profile'))).toEqual([]);
});

test('what was written with a session is not shown to another account', async ({ page, context }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await name(page).fill('Persona Privada');
  // The session ends without signing out, and somebody else signs in on the same tab.
  await context.clearCookies();
  await context.addCookies([{ name: 'yuntox_demo_account', value: '5511111111', url: page.url() }]);
  await seedConsent(page, '5511111111');
  await page.goto('/agreements/new');
  await expect(name(page)).toHaveValue('');
});

test('a guest does not find what was written with an expired session', async ({ page, context }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await name(page).fill('Persona Privada');
  await fillLoan(page);
  await context.clearCookies();
  await page.goto('/simulator');
  await expect(amount(page)).toHaveValue('');
  expect(await drafts(page)).toEqual(['yuntox.profile.5500000000']);
});
