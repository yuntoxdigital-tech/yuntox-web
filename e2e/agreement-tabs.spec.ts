import { expect, test, type Page } from '@playwright/test';
import { calculate, createDraft, press, share, signIn } from './support';
import { openSecondTab, stored } from './steps-support';

const OUTDATED = 'Este acuerdo cambió mientras lo editabas.';
const amount = (page: Page) => page.getByLabel('Monto del préstamo', { exact: true });

async function saveAmount(page: Page, value: string): Promise<void> {
  await amount(page).fill(value);
  await calculate(page);
  await press(page, 'Guardar cambios');
}

async function openEditors(page: Page): Promise<Page> {
  await signIn(page);
  await createDraft(page);
  const folio = String((await stored(page))[0]?.folio);
  await page.goto(`/agreements/${folio}/edit`);
  await expect(amount(page)).toHaveValue(/^10000/);
  return openSecondTab(page, page.url());
}

test('a second tab does not overwrite what the first one saved', async ({ page }) => {
  const other = await openEditors(page);
  await saveAmount(other, '99000');
  await expect(other.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeHidden();
  await saveAmount(page, '55000');
  await expect(page.getByText(OUTDATED)).toBeVisible();
  await expect(amount(page)).toHaveValue('55000');
  expect((await stored(page))[0]).toMatchObject({ quote: { terms: { principalCents: 9_900_000 } } });
  await press(page, 'Ver la versión nueva');
  await expect(amount(page)).toHaveValue(/^99000/);
});

test('an editor opened before sharing does not publish a version', async ({ page }) => {
  const other = await openEditors(page);
  await other.goto(page.url().replace('/edit', '/protection'));
  await share(other);
  await saveAmount(page, '55000');
  await expect(page.getByText(OUTDATED)).toBeVisible();
  expect((await stored(page))[0]).toMatchObject({ version: 1, status: 'sent', revisions: [] });
});

test('safeguards marked in one tab do not erase the ones saved in another', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Referencias personales').check();
  const other = await openSecondTab(page, page.url());
  await other.getByLabel('Pagaré mercantil digital').check();
  await press(other, 'Continuar al paso 3');
  await expect(other.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();

  await press(page, 'Continuar al paso 3');
  await expect(page.getByText(OUTDATED)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Pagaré mercantil digital')).toBeChecked();
  await expect(page.getByText('Los respaldos guardados cambiaron')).toBeVisible();
  await press(page, 'Recuperar lo que habías marcado');
  await expect(page.getByLabel('Referencias personales')).toBeChecked();
  await expect(page.getByLabel('Pagaré mercantil digital')).not.toBeChecked();
  expect((await stored(page))[0]).toMatchObject({
    safeguards: ['officialId', 'proofOfAddress', 'promissoryNote'],
  });
});
