import { expect, test, type Page } from '@playwright/test';
import { LEGAL_DOCUMENTS } from '../src/shared/domain/consent';
import { expectAccessible, expectNoHorizontalScroll, press, signIn } from './support';

const DRAFT = 'Borrador pendiente de aprobación legal';
const consents = (page: Page, phone = '5500000000') =>
  page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key) ?? '[]') as {
        document: string;
        version: string;
        acceptedAt: string;
      }[],
    `yuntox.consent.${phone}`,
  );

test('anyone reads the drafts from the footer, and search engines do not index them', async ({ page }) => {
  for (const { link, path } of [
    { link: 'Términos y condiciones', path: '/terms' },
    { link: 'Aviso de privacidad', path: '/privacy' },
  ]) {
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: link }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1, name: link })).toBeVisible();
    await expect(page.getByText(/^Versión 0\.\d+ · /)).toBeVisible();
    await expect(page.getByText(DRAFT).first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  }
  await expect(page.getByRole('heading', { name: 'Cómo ejercer tus derechos' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cómo pedir la baja de tu cuenta' })).toBeVisible();
});

test('a new account keeps the version and date it accepted', async ({ page }) => {
  await page.goto('/register');
  const box = page.getByLabel(/He leído y acepto/);
  await expect(box).not.toBeChecked();
  await page.getByLabel('Número de celular').fill('5500000002');
  await page.getByLabel('Crea una contraseña').fill('Demo2026!');
  await press(page, 'Continuar');
  await expect(page.getByText('Acepta las condiciones para continuar.')).toBeVisible();
  await box.check();
  await press(page, 'Continuar');
  await page.getByLabel('Código de verificación').fill('842915');
  await press(page, 'Verificar');
  await expect(page.getByRole('link', { name: 'Completar mi perfil' })).toBeVisible();
  const records = await consents(page, '5500000002');
  expect(records.map(({ document, version }) => [document, version])).toEqual([
    ['terms', LEGAL_DOCUMENTS.terms.version],
    ['privacy', LEGAL_DOCUMENTS.privacy.version],
  ]);
  expect(Date.parse(records[0]?.acceptedAt ?? '')).not.toBeNaN();
  await page.goto('/home');
  await expect(page.getByRole('heading', { level: 1, name: /Hola/ })).toBeVisible();
});

test('a change of version asks again on entering', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => {
    const key = 'yuntox.consent.5500000000';
    const records = JSON.parse(localStorage.getItem(key) ?? '[]') as { version: string }[];
    localStorage.setItem(key, JSON.stringify(records.map((record) => ({ ...record, version: '0.0' }))));
  });
  await page.goto('/agreements');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Actualizamos nuestros documentos' }),
  ).toBeVisible();
  const box = page.getByLabel(/He leído y acepto/);
  await expect(box).not.toBeChecked();
  await press(page, 'Aceptar y continuar');
  await expect(page.getByText('Acepta las condiciones para continuar.')).toBeVisible();
  await box.check();
  await press(page, 'Aceptar y continuar');
  await expect(page.getByRole('heading', { level: 1, name: 'Mis acuerdos' })).toBeVisible();
  const current: string[] = [LEGAL_DOCUMENTS.terms.version, LEGAL_DOCUMENTS.privacy.version];
  expect((await consents(page)).filter(({ version }) => current.includes(version))).toHaveLength(2);
});

test('identity data need their own consent, never checked beforehand', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Número de celular').fill('5500000003');
  await page.getByLabel('Crea una contraseña').fill('Demo2026!');
  await page.getByLabel(/He leído y acepto/).check();
  await press(page, 'Continuar');
  await page.getByLabel('Código de verificación').fill('842915');
  await press(page, 'Verificar');
  await page.getByRole('link', { name: 'Completar mi perfil' }).click();

  const box = page.getByLabel(/Autorizo expresamente/);
  await expect(box).not.toBeChecked();
  await page.getByLabel('CURP').fill('LOGA900101MDFPRN09');
  await press(page, 'Guardar borrador');
  await expect(page.getByText('Sin esta autorización no podemos guardar tus datos.')).toBeVisible();
  const profile = () => page.evaluate(() => sessionStorage.getItem('yuntox.profile.5500000003'));
  expect(await profile()).toBeNull();
  await box.check();
  await press(page, 'Guardar borrador');
  await expect(page.getByText(/Autorizaste el uso de tus datos de identidad el/)).toBeVisible();
  expect(await profile()).toContain('LOGA900101MDFPRN09');
  expect((await consents(page, '5500000003')).map(({ document }) => document)).toContain('identity');
});

for (const { width, rootSize } of [
  { width: 360, rootSize: '100%' },
  { width: 1440, rootSize: '100%' },
  { width: 360, rootSize: '200%' },
]) {
  test(`legal pages and the consent screen fit at ${width}px, text ${rootSize}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async () => {
      await page.getByRole('heading', { level: 1 }).waitFor();
      await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    };
    for (const path of ['/terms', '/privacy']) {
      await page.goto(path);
      await check();
    }
    await signIn(page);
    await page.evaluate(() => localStorage.removeItem('yuntox.consent.5500000000'));
    await page.goto('/home');
    await expect(page.getByRole('heading', { level: 1, name: 'Antes de continuar' })).toBeVisible();
    await check();
    await page.getByRole('button', { name: 'Aceptar y continuar' }).focus();
    await expect(page.getByRole('button', { name: 'Aceptar y continuar' })).toBeInViewport({ ratio: 1 });
  });
}
