import { expect, type Page } from '@playwright/test';
import { calculate, fillLoan, press, seedConsent, signIn } from './support';

export const OWNER = '5500000000';
export const OTHER = '5500000011';
export const THIRD = '5500000012';

export const main = (page: Page) => page.getByRole('main');
export const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name });
export const dialog = (page: Page) => page.getByRole('dialog');

/** Another demo account in the same browser. Signing out would delete the data, so only the session changes. */
export async function switchTo(page: Page, phone: string): Promise<void> {
  await page
    .context()
    .addCookies([{ name: 'yuntox_demo_account', value: phone, url: new URL('/', page.url()).href }]);
  await seedConsent(page, phone);
}

export interface Shared {
  path: string;
  folio: string;
}

export async function markSent(page: Page): Promise<string> {
  const url = (await dialog(page).locator('[data-share-url]').innerText()).trim();
  await press(page, 'Marcar como enviada');
  await expect(dialog(page)).toBeHidden();
  return new URL(url).pathname;
}

export async function share(page: Page, safeguards: string[] = []): Promise<Shared> {
  await signIn(page);
  await page.goto('/agreements/new');
  await fillLoan(page);
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await press(page, 'Continuar al paso 2');
  for (const safeguard of safeguards) await page.getByLabel(safeguard).check();
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');
  const path = await markSent(page);
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
  return { path, folio: new URL(page.url()).pathname.split('/').at(-1) ?? '' };
}

export async function openAs(page: Page, phone: string, path: string): Promise<void> {
  await switchTo(page, phone);
  await page.goto(path);
}

export const name = (page: Page) => page.getByLabel('Tu nombre');

/** The email and the age, asked the first time an account accepts. */
export async function accept(page: Page): Promise<void> {
  await press(page, 'Aceptar propuesta');
  await dialog(page).getByLabel('Tu correo electrónico').fill('daniela@example.com');
  await dialog(page)
    .getByLabel(/18 años/)
    .check();
  await press(page, 'Guardar y continuar');
  await expect(dialog(page)).toContainText('Aceptas la versión 1');
  await press(page, 'Sí, acepto la propuesta');
}
