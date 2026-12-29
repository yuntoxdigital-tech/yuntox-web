import { expect, test } from '@playwright/test';
import {
  acceptAsCounterparty,
  calculate,
  createDraft,
  fillLoan,
  payService,
  press,
  seedConsent,
  share as shareDraft,
  signIn,
} from './support';
import { accept, dialog, heading, main, name, openAs, OTHER, share, switchTo, THIRD } from './two-accounts';

test('who was invited reads the other name in the history, not its own', async ({ page }) => {
  const { path } = await share(page);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela Ficticia');
  await accept(page);
  const history = main(page).getByRole('region', { name: 'Historial' });
  await expect(history).toContainText('Ana Ejemplo');
  await expect(history).not.toContainText('Daniela García');
});

test('an open link follows the account of the browser when the tab comes back', async ({ page }) => {
  const { path } = await share(page);
  await openAs(page, OTHER, path);
  await expect(heading(page, /te envió una propuesta/)).toBeVisible();
  await switchTo(page, THIRD);
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await expect(heading(page, 'Te compartieron una propuesta de préstamo')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Crear cuenta' })).toBeVisible();
  await expect(main(page)).not.toContainText('$10,000.00');
});

test('who shares without a complete profile writes its name, and the other person reads it', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('Número de celular').fill('5500000000');
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo2026!');
  await seedConsent(page);
  await press(page, 'Iniciar sesión');
  await expect(page.getByRole('link', { name: 'Completar mi perfil' })).toBeVisible();
  await page.goto('/agreements/new');
  await fillLoan(page);
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await press(page, 'Continuar al paso 2');
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');
  await dialog(page).getByLabel('Tu nombre').fill('Paula');
  await dialog(page).getByLabel('Tu primer apellido').fill('Ficticia');
  await dialog(page).getByLabel('Tu correo electrónico').fill('paula@example.com');
  await dialog(page)
    .getByLabel(/18 años/)
    .check();
  await press(page, 'Guardar y ver la liga');
  const url = (await dialog(page).locator('[data-share-url]').innerText()).trim();
  await press(page, 'Marcar como enviada');
  await openAs(page, OTHER, new URL(url).pathname);
  await expect(heading(page, 'Paula Ficticia te envió una propuesta de préstamo')).toBeVisible();
});

test('a badly encoded address of the server is not found, not an error', async ({ page, request }) => {
  await page.goto('/');
  for (const path of ['/api/bff/%E0%A4%A', '/api/signing/%E0%A4%A'])
    expect((await request.get(path)).status()).toBe(404);
});

test('the rest of the profile is asked after the payment', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Contrato de mutuo con interés').check();
  await shareDraft(page);
  await acceptAsCounterparty(page);
  const formalize = page.url();
  await page.evaluate(() => sessionStorage.removeItem('yuntox.profile.5500000000'));
  await page.goto(formalize);
  await expect(main(page)).not.toContainText('Completa tu perfil para formalizar');
  await payService(page);
  await expect(main(page)).toContainText('Completa tu perfil para formalizar');
});
