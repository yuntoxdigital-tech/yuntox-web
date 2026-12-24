import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, follow, press } from '../support';
import { FakeApi } from './fake-api';

const API_PORT = 4599;
let api: FakeApi;

test.describe.configure({ mode: 'serial' });
test.beforeEach(async () => {
  api = new FakeApi();
  await api.listen(API_PORT);
});
test.afterEach(() => api.close());

async function logIn(page: Page, password = 'Correcta1!'): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Número de celular').fill('5512345678');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill(password);
  await press(page, 'Iniciar sesión');
}

async function createDraft(page: Page): Promise<void> {
  await page.goto('/agreements/new');
  await press(page, 'Calcular');
  await page.getByLabel('Nombre de quien recibirá el préstamo').fill('Daniela García');
  await press(page, 'Continuar a respaldos');
  await press(page, 'Continuar a la revisión');
  await expect(page.getByRole('heading', { name: 'Revisa tu propuesta' })).toBeVisible();
}

test('signs in, creates and sends an agreement without demo steps', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', ({ message }) => consoleErrors.push(message));
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Usar cuenta de prueba' })).toBeHidden();
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await expect(page.getByText('Demostración con datos ficticios')).toBeHidden();
  await expectAccessible(page);

  await createDraft(page);
  await press(page, 'Compartir propuesta');
  await press(page, 'Enviar propuesta');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir vista de la contraparte' })).toBeHidden();

  const creation = api.calls.find(({ method, path }) => method === 'POST' && path === '/agreements');
  expect(creation?.body).toHaveProperty('terms');
  expect(creation?.body).not.toHaveProperty('quote');
  await expect(page.getByText('El acuerdo se guardó con un total')).toBeHidden();
  await page.goto('/agreements/YTX-1/formalize');
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('warns when the API saves a different total', async ({ page }) => {
  api.extraCents = 100;
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await createDraft(page);
  await expect(page.getByText(/El acuerdo se guardó con un total de .+, distinto de los/)).toBeVisible();
});

test('says that the password is wrong', async ({ page }) => {
  await logIn(page, 'Equivocada1!');
  await expect(page.getByRole('alert').filter({ hasText: /contraseña/i })).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('renews an expired session once and finishes what the person asked for', async ({ page }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await createDraft(page);
  api.expireAccess();
  await press(page, 'Compartir propuesta');
  await press(page, 'Enviar propuesta');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
  expect(api.countOf('/auth/refresh')).toBe(1);
  expect(api.agreements[0]?.events).toHaveLength(2);
});

test('explains a session that ended and an API that does not answer', async ({ page }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  api.isDown = true;
  await page.goto('/agreements');
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/agreements/);

  api.isDown = false;
  api.isSessionOver = true;
  api.expireAccess();
  await page.goto('/agreements');
  await expect(
    page
      .getByText(/sesión/i)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  expect((await page.context().cookies()).filter(({ value }) => value)).toEqual([]);
});

test('signs out', async ({ page }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await follow(page, 'Acuerdos');
  await press(page, 'Cerrar sesión');
  await expect(page).toHaveURL('/');
  expect(api.countOf('/auth/logout')).toBe(1);
  await page.goto('/agreements');
  await expect(page).toHaveURL(/\/login/);
});
