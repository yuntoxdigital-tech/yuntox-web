import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  calculate,
  createDraft,
  expectAccessible,
  expectNoHorizontalScroll,
  fillLoan,
  fillLogin,
  follow,
  press,
  signIn,
} from './support';

const dialogOf = (page: Page) => page.getByRole('dialog', { name: 'Comparte tu propuesta' });

async function openShare(page: Page): Promise<void> {
  await createDraft(page);
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');
}

const linkIn = async (page: Page): Promise<string> =>
  (await dialogOf(page).locator('[data-share-url]').innerText()).trim();

/** Shares and marks as sent, answering with the path of the link and the folio. */
async function shareLink(page: Page): Promise<{ path: string; folio: string }> {
  await signIn(page);
  await openShare(page);
  const path = new URL(await linkIn(page)).pathname;
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
  return { path, folio: new URL(page.url()).pathname.split('/').at(-1) ?? '' };
}

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

test('offers the channels with the message and a link of 128 bits', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await signIn(page);
  await openShare(page);
  const dialog = dialogOf(page);
  const url = await linkIn(page);
  expect(new URL(url).pathname).toMatch(/^\/i\/[A-Za-z0-9_-]{22}$/);
  await expect(dialog.getByText(/solo funciona en este mismo navegador/)).toBeVisible();

  const message = async (name: string) =>
    decodeURIComponent((await dialog.getByRole('link', { name }).getAttribute('href')) ?? '');
  expect(await message('WhatsApp')).toContain(
    'https://wa.me/?text=Hola Daniela García, te envié una propuesta de préstamo por $10,000 MXN en YUNTOX. Revísala aquí: ',
  );
  expect(await message('WhatsApp')).toContain(url);
  expect(await message('Correo')).toContain('$10,000 MXN');
  expect(await message('Correo')).toContain(url);
  // A computer with a mouse has nowhere to write a text message from.
  await expect(dialog.getByRole('link', { name: 'Mensaje de texto' })).toHaveCount(0);

  await dialog.getByRole('button', { name: 'Copiar enlace' }).click();
  await expect(dialog.getByRole('status')).toHaveText('Enlace copiado al portapapeles');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);

  await press(page, 'Marcar como enviada');
  await press(page, 'Reenviar acuerdo');
  expect(await linkIn(page)).toBe(url);
  // The channel is kept when it can be told.
  expect(await page.evaluate(() => localStorage.getItem('yuntox.share-links'))).toContain('"channel":"copy"');
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('offers a text message too', async ({ page }) => {
    await signIn(page);
    await openShare(page);
    await expect(dialogOf(page).getByRole('link', { name: 'Mensaje de texto' })).toHaveAttribute(
      'href',
      /^sms:\?&body=/,
    );
  });
});

test('asks who shares for an email and to be an adult', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Número de celular').fill('5500000004');
  await page.getByLabel('Crea una contraseña').fill('Demo2026!');
  await page.getByLabel(/He leído y acepto/).check();
  await press(page, 'Continuar');
  await page.getByLabel('Código de verificación').fill('842915');
  await press(page, 'Verificar');
  await expect(page.getByRole('link', { name: 'Completar mi perfil' })).toBeVisible();

  await page.goto('/agreements/new');
  await fillLoan(page);
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');

  const dialog = dialogOf(page);
  await expect(dialog.getByRole('button', { name: 'Marcar como enviada' })).toHaveCount(0);
  await expect(dialog.getByRole('link', { name: 'WhatsApp' })).toHaveCount(0);
  await expect(dialog.getByLabel(/18 años/)).not.toBeChecked();
  await press(page, 'Guardar y ver la liga');
  await expect(dialog.getByText('Revisa el correo.')).toBeVisible();
  await expect(dialog.getByText(/Solo personas mayores de 18/)).toBeVisible();
  await dialog.getByLabel('Tu nombre').fill('Ana');
  await dialog.getByLabel('Tu primer apellido').fill('Ficticia');
  await dialog.getByLabel('Tu correo electrónico').fill('ana@example.com');
  await dialog.getByLabel(/18 años/).check();
  await press(page, 'Guardar y ver la liga');
  await expect(dialog.getByRole('link', { name: 'WhatsApp' })).toBeVisible();
});

test('without a session reveals nothing and comes back after signing in', async ({ page }) => {
  const { path, folio } = await shareLink(page);
  await page.context().clearCookies();
  const response = await page.goto(path);
  expect(response?.headers()).toMatchObject({
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow',
  });
  expect(response?.headers()['cache-control']).toContain('no-store');
  await expect(heading(page, 'Te compartieron una propuesta de préstamo')).toBeVisible();
  await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  // Neither the screen nor the preview of a chat names the person, the amount or the folio.
  const everything = `${await page.content()}\n${await (await page.request.get(path)).text()}`;
  for (const secret of ['Daniela', '10,000', folio]) expect(everything).not.toContain(secret);
  await expect(page.getByRole('main').getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute(
    'href',
    `/register?next=${encodeURIComponent(path)}`,
  );

  await page.getByRole('main').getByRole('link', { name: 'Ya tengo cuenta' }).click();
  await fillLogin(page);
  await press(page, 'Iniciar sesión');
  await expect(page).toHaveURL(path);
  await expect(page.getByRole('link', { name: 'Ver mi acuerdo' })).toBeVisible();
});

test('creating an account from a link comes back to it', async ({ page }) => {
  const { path } = await shareLink(page);
  await page.context().clearCookies();
  await page.goto(path);
  await page.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Número de celular').fill('5500000005');
  await page.getByLabel('Crea una contraseña').fill('Demo2026!');
  await page.getByLabel(/He leído y acepto/).check();
  await press(page, 'Continuar');
  await page.getByLabel('Código de verificación').fill('842915');
  await press(page, 'Verificar');
  await follow(page, 'Continuar donde me quedé');
  await expect(page).toHaveURL(path);
  await expect(heading(page, 'Ana Ejemplo te envió una propuesta de préstamo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aceptar propuesta' })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('Costo del servicio');
});

test('says when a link was altered or expired', async ({ page }) => {
  const { path } = await shareLink(page);
  const altered = path.slice(0, 3) + (path[3] === 'A' ? 'B' : 'A') + path.slice(4);
  await page.goto(altered);
  await expect(heading(page, 'Esta liga no es válida')).toBeVisible();
  await page.goto('/i/short');
  await expect(heading(page, 'Esta liga no es válida')).toBeVisible();

  await page.evaluate(() => {
    const key = 'yuntox.agreements.v5.5500000000';
    const [first, ...rest] = JSON.parse(localStorage.getItem(key) ?? '[]') as { updatedAt: string }[];
    const old = new Date(Date.now() - 40 * 86_400_000).toISOString();
    localStorage.setItem(key, JSON.stringify([{ ...first, updatedAt: old }, ...rest]));
  });
  await page.goto(path);
  await expect(heading(page, 'Esta liga no es válida')).toBeVisible();
});

test('the link stays the same after a new version and closes with an answer', async ({ page }) => {
  const { path, folio } = await shareLink(page);
  await follow(page, 'Modificar acuerdo');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Guardar y reenviar');
  await expect(dialogOf(page).getByText('Guardamos la versión 2. Falta reenviarla.')).toBeVisible();
  expect(new URL(await linkIn(page)).pathname).toBe(path);
  // Who opens its own link reads its summary, with nothing to answer.
  await page.goto(path);
  await expect(page.getByRole('link', { name: 'Ver mi acuerdo' })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('$10,000.00');
  await expect(page.getByRole('button', { name: 'Aceptar propuesta' })).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText('Costo del servicio');

  await page.goto(`/agreements/${folio}/counterparty`);
  await answer(page, 'accept');
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));
  await page.goto(path);
  await expect(heading(page, 'Tu liga de propuesta de préstamo')).toBeVisible();
  await expect(page.getByRole('main')).toContainText('no admite otra respuesta');
});

test('a link list that cannot be read is an error, not a crash', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('yuntox.share-links', '{broken'));
  await page.goto(`/i/${'A'.repeat(22)}`);
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const { width, rootSize } of [
  { width: 360, rootSize: '100%' },
  { width: 1440, rootSize: '100%' },
  { width: 360, rootSize: '200%' },
]) {
  test(`the share dialog and the public page fit at ${width}px, text ${rootSize}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async () => {
      await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    };
    await signIn(page);
    await openShare(page);
    const dialog = dialogOf(page);
    const path = new URL(await linkIn(page)).pathname;
    await check();
    // Nothing is cut sideways inside the dialog, and what takes the focus is brought into view.
    const body = dialog.locator('[data-dialog-body]');
    expect(await body.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    for (const target of [
      dialog.getByRole('link', { name: 'WhatsApp' }),
      dialog.getByRole('button', { name: 'Copiar enlace' }),
      dialog.getByRole('button', { name: 'Marcar como enviada' }),
    ]) {
      await target.focus();
      // Under 1 only by the rounding of fractions of a pixel.
      await expect(target).toBeInViewport({ ratio: 0.99 });
    }
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await check();
    await page.context().clearCookies();
    await page.goto(path);
    await expect(page.getByRole('main').getByRole('link', { name: 'Crear cuenta' })).toBeVisible();
    await check();
  });
}
