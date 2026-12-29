import { expect, test, type Page } from '@playwright/test';
import { acceptAsCounterparty, createDraft, deliverDocuments, share, signIn } from './support';

const KEY = 'yuntox.agreements.v5.5500000000';

async function accepted(page: Page): Promise<string> {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Pagaré mercantil digital').check();
  await share(page);
  await acceptAsCounterparty(page);
  await expect(page.getByRole('link', { name: 'Subir documentos' })).toBeVisible();
  return new URL(page.url()).pathname.split('/')[2] ?? '';
}

test('a payment unconfirmed after two minutes offers to ask again before paying', async ({ page }) => {
  await accepted(page);
  const href = (await page.getByRole('link', { name: 'Ir a pagar' }).getAttribute('href')) ?? '';
  await page.clock.install();
  await page.goto(`${href}?estado=exito`);
  await expect(page.getByRole('heading', { level: 1, name: 'Estamos confirmando tu pago' })).toBeVisible();
  await page.clock.fastForward('02:01');
  const again = page.getByRole('button', { name: 'Volver a consultar' });
  const pay = page.getByRole('button', { name: /^Continuar al pago/ });
  await expect(again).toHaveClass(/(^| )bg-primary( |$)/);
  await expect(pay).not.toHaveClass(/(^| )bg-primary( |$)/);
  const [first, second] = [await again.boundingBox(), await pay.boundingBox()];
  expect(first?.y).toBeLessThan(second?.y ?? 0);
});

test('a card with a header and no content leaves no room under it', async ({ page }) => {
  const folio = await accepted(page);
  await page.goto(`/agreements/${folio}/documents`);
  const header = page.getByRole('region', { name: 'INE o pasaporte' }).locator('header');
  await expect(header).toHaveCSS('margin-bottom', '0px');
});

test('a cancelled agreement does not say its documentation is complete', async ({ page }) => {
  const folio = await accepted(page);
  await deliverDocuments(page);
  const complete = page.getByText('Documentación completa');
  await page.goto(`/agreements/${folio}/documents`);
  await expect(complete).toBeVisible();

  await page.evaluate((key) => {
    const [first, ...rest] = JSON.parse(localStorage.getItem(key) ?? '[]');
    localStorage.setItem(key, JSON.stringify([{ ...first, status: 'cancelled' }, ...rest]));
  }, KEY);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Documentos del acuerdo' })).toBeVisible();
  await expect(complete).toHaveCount(0);
});
