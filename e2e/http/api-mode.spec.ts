import { expect, test, type Page } from '@playwright/test';
import { calculate, expectAccessible, fillLoan, follow, press } from '../support';
import { FakeApi } from './fake-api';
import { asCounterparty } from '@/features/agreements/domain/participation';
import { applyCommand, createDraft as draftOf } from '@/features/agreements/domain/lifecycle';
import { calculateQuote } from '@/shared/domain/loan';
import { addDays, businessDate } from '@/shared/lib/dates';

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
  await fillLoan(page);
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await expect(page.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();
}

test('signs in, creates and sends an agreement without demo steps', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', ({ message }) => consoleErrors.push(message));
  await page.goto('/login');
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await expect(page.getByText('Versión de demostración')).toBeHidden();
  await expectAccessible(page);

  await createDraft(page);
  await press(page, 'Compartir propuesta');
  await press(page, 'Enviar propuesta');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir vista de la contraparte' })).toBeHidden();
  // The same link can be sent again from the detail; there is nothing left to mark.
  await press(page, 'Reenviar acuerdo');
  await expect(page.getByRole('dialog').getByRole('link', { name: 'WhatsApp' })).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button', { name: /enviada|Enviar/ })).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();

  const creation = api.calls.find(({ method, path }) => method === 'POST' && path === '/agreements');
  expect(creation?.body).toHaveProperty('terms');
  expect(creation?.body).not.toHaveProperty('quote');
  await expect(page.getByText('El acuerdo se guardó con un total')).toBeHidden();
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

test('a tab opened by another account does not act on this session', async ({ page, context }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await createDraft(page);
  const account = (await context.cookies()).find(({ name }) => name.endsWith('yuntox_account'));
  if (!account) throw new Error('Missing account cookie');
  await context.addCookies([{ ...account, value: '5599999999' }]);
  await press(page, 'Compartir propuesta');
  await press(page, 'Enviar propuesta');
  await expect(page.getByText('Tu sesión terminó').first()).toBeVisible();
  expect(api.agreements[0]).toMatchObject({ status: 'draft' });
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

test('saving a shared proposal already sends the new version', async ({ page }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await createDraft(page);
  await press(page, 'Compartir propuesta');
  await press(page, 'Enviar propuesta');
  await follow(page, 'Modificar acuerdo');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Guardar y reenviar');
  // The share sheet opens over the new version.
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: 'WhatsApp' })).toBeVisible();
  expect(api.agreements[0]).toMatchObject({ version: 2, status: 'sent' });
  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page).toHaveURL(/\/agreements\/YTX-1$/);
  await expect(page.getByText('Falta reenviarla')).toHaveCount(0);
});

test('a shared link is resolved by the API without a session, and only from this site', async ({
  page,
  request,
}) => {
  await page.goto(`/i/${'A'.repeat(22)}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Esta liga no es válida' })).toBeVisible();
  expect(api.calls.find(({ path }) => path === '/links/resolve')?.body).toEqual({ token: 'A'.repeat(22) });
  const forged = await request.post('/api/links', {
    headers: { origin: 'https://evil.example' },
    data: { token: 'A'.repeat(22) },
  });
  expect(forged.status()).toBe(403);
  expect(api.countOf('/links/resolve')).toBe(1);
});

test('a shared link renews an expired session once, or opens it as a guest', async ({ page }) => {
  const link = `/i/${'A'.repeat(22)}`;
  const heading = page.getByRole('heading', { level: 1, name: 'Esta liga no es válida' });
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  api.expireAccess();
  await page.goto(link);
  await expect(heading).toBeVisible();
  expect(api.countOf('/auth/refresh')).toBe(1);

  api.isSessionOver = true;
  api.expireAccess();
  await page.goto(link);
  await expect(heading).toBeVisible();
  await expect(page).toHaveURL(link);
  await expect(page.getByRole('main').getByRole('link', { name: 'Ir a Inicio' })).toHaveAttribute(
    'href',
    '/',
  );
  // The header agrees with the page: there is no account to go to.
  const header = page.getByRole('navigation', { name: 'Principal' });
  await expect(header.getByRole('link', { name: 'Entrar' })).toBeVisible();
  await expect(header.getByRole('link', { name: 'Ir a mi cuenta' })).toHaveCount(0);
});

test('the public header leads to the account only while signed in', async ({ page }) => {
  const header = page.getByRole('navigation', { name: 'Principal' });
  await page.goto('/');
  await expect(header.getByRole('link', { name: 'Entrar' })).toBeVisible();
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await page.goto('/');
  await expect(header.getByRole('link', { name: 'Ir a mi cuenta' })).toBeVisible();
});

/** A proposal somebody else sent, as the API shows it to whoever it was sent to. */
function invitation() {
  const quote = calculateQuote({
    name: 'Préstamo personal',
    principalCents: 1_000_000,
    interest: { method: 'fixed', amountCents: 150_000 },
    lateFee: { kind: 'daily', amountCents: 1_000 },
    frequency: 'monthly',
    customDays: 0,
    installmentCount: 12,
    startDate: businessDate(),
    firstPaymentDate: addDays(businessDate(), 31),
  });
  if (!quote.ok) throw new Error(quote.error);
  const now = new Date().toISOString();
  const draft = draftOf(
    'YTX-2099-00001',
    { role: 'lender', counterpartyName: 'Daniela', quote: quote.value, safeguards: [] },
    now,
  );
  const sent = applyCommand(draft, { type: 'send' }, now);
  if (!sent.ok) throw new Error('not sent');
  return asCounterparty(sent.value);
}

test('answers a link through the API, with the version that was read', async ({ page }) => {
  const proposal = invitation();
  api.proposal = proposal;
  await logIn(page);
  // Leaving before the session is saved would cancel the sign in.
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await page.goto(`/i/${'A'.repeat(22)}`);
  await page.getByLabel('Tu nombre').fill('Persona Invitada');
  await press(page, 'Rechazar');
  await press(page, 'Sí, rechazar');
  await expect(page).toHaveURL(/\/agreements\/YTX-2099-00001$/);
  expect(api.calls.find(({ path }) => path === '/links/respond')?.body).toEqual({
    token: 'A'.repeat(22),
    version: proposal.version,
    updatedAt: proposal.updatedAt,
    type: 'decline',
    name: 'Persona Invitada',
  });
});

test('lists the notices of the API, leaves out unknown kinds and marks them read', async ({ page }) => {
  const notice = {
    id: 'n-1',
    kind: 'accepted',
    folio: 'YTX-1',
    at: new Date().toISOString(),
    isRead: false,
    name: 'Préstamo personal',
    noun: 'propuesta',
    otherRole: 'borrower',
  };
  api.notices = [notice, { ...notice, id: 'n-2', kind: 'somethingNew' }];
  await logIn(page);
  await page.getByRole('link', { name: 'Avisos: 1 sin leer' }).click();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await press(page, 'Marcar todos como leídos');
  await expect
    .poll(() => api.calls.find(({ path }) => path === '/notices/read')?.body)
    .toEqual({
      ids: ['n-1'],
    });
  await expectAccessible(page);
});

test('who started is not offered to answer for the other person', async ({ page }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await createDraft(page);
  await press(page, 'Compartir propuesta');
  await press(page, 'Enviar propuesta');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
  await page.goto('/agreements/YTX-1/counterparty');
  await expect(page.getByRole('link', { name: 'Ver acuerdo' })).toBeVisible();
  await expect(page.getByText('Ayuda de demostración')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Aceptar propuesta' })).toHaveCount(0);
});

test('withdrawing the identity consent reads the profile again', async ({ page }) => {
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await follow(page, 'Perfil');
  await press(page, 'Retirar mi autorización');
  await expect(page.getByRole('dialog')).not.toContainText('Borraremos');
  const reads = api.countOf('/profile');
  await press(page, 'Retirar autorización');
  await expect.poll(() => api.countOf('/profile')).toBeGreaterThan(reads);
});

test('a double click sends one answer', async ({ page }) => {
  api.proposal = invitation();
  await logIn(page);
  await expect(page.getByText('0 acuerdos activos')).toBeVisible();
  await page.goto(`/i/${'A'.repeat(22)}`);
  await page.getByLabel('Tu nombre').fill('Persona Invitada');
  await press(page, 'Rechazar');
  await page.getByRole('button', { name: 'Sí, rechazar' }).evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(page).toHaveURL(/\/agreements\/YTX-2099-00001$/);
  expect(api.countOf('/links/respond')).toBe(1);
});
