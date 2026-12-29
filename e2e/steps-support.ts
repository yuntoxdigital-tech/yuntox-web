import { expect, type Page } from '@playwright/test';
import { calculate, fillLoan, press } from './support';

export const AVAL = 'Aval - Obligado solidario';

export async function startRequest(page: Page): Promise<void> {
  await page.goto('/agreements/new?role=borrower');
  await fillLoan(page);
  await page.getByLabel('Nombre del prestamista').fill('Daniela García');
  await calculate(page);
  await press(page, 'Continuar al paso 2');
  await expect(page.getByRole('heading', { name: '¿Qué nivel de seguridad ofreces?' })).toBeVisible();
}

export async function fillSupport(page: Page): Promise<void> {
  await page.getByLabel('Nombre completo del aval').fill('Persona Aval');
  await page.getByLabel('WhatsApp del aval (10 dígitos)').fill('5500000001');
  await page.getByLabel('Correo del aval').fill('aval@example.com');
  await page.getByLabel('Describe el bien que dejas en garantía').fill('Motocicleta 2020');
  await page.getByLabel('Valor aproximado del bien').fill('25000');
}

export const stored = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('yuntox.agreements.v5.5500000000') ?? '[]') as Record<
        string,
        unknown
      >[],
  );

/** A tab of the same session, with what this one keeps for the account. */
export async function openSecondTab(page: Page, url: string): Promise<Page> {
  const kept = await page.evaluate(() =>
    Object.entries(sessionStorage).filter(([key]) => /profile/.test(key)),
  );
  const other = await page.context().newPage();
  await other.addInitScript((entries) => {
    for (const [key, value] of entries) sessionStorage.setItem(key, value);
  }, kept);
  await other.goto(url);
  return other;
}
