import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  calculate,
  brokenWords,
  createDraft,
  expectNoHorizontalScroll,
  fillLoan,
  follow,
  press,
  seedExamples,
  share,
  signIn,
} from './support';

const PHONE = '5500000000';
const OTHER = '5511111111';
const DRAFT = 'Borrador pendiente de aprobación legal';

const dialog = (page: Page) => page.getByRole('dialog');

async function openShare(page: Page): Promise<void> {
  await createDraft(page);
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');
  await expect(dialog(page).locator('[data-share-url]')).toBeVisible();
}

const linkPath = async (page: Page): Promise<string> =>
  new URL((await dialog(page).locator('[data-share-url]').innerText()).trim()).pathname;

async function switchAccount(page: Page): Promise<void> {
  await page.evaluate((phone) => (document.cookie = `yuntox_demo_account=${phone}; path=/`), OTHER);
}

const setTextSize = (page: Page, size: string) =>
  page.addStyleTag({ content: `html { font-size: ${size} }` });

for (const rootSize of ['100%', '200%']) {
  test(`1. the channels come before marking it as sent at 360px, text ${rootSize}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await signIn(page);
    await openShare(page);
    await setTextSize(page, rootSize);
    await expectNoHorizontalScroll(page);
    const whatsApp = dialog(page).getByRole('link', { name: 'WhatsApp' });
    await expect(whatsApp).toBeInViewport({ ratio: 0.99 });
    const channel = await whatsApp.boundingBox();
    const mark = await dialog(page).getByRole('button', { name: 'Marcar como enviada' }).boundingBox();
    expect(mark?.y ?? 0).toBeGreaterThan(channel?.y ?? Infinity);
  });
}

test('2. who asks for the loan never reads "propuesta"', async ({ page }) => {
  await signIn(page);
  const check = async (where: string) => {
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
    // The answer and its result say "propuesta" also for a request.
    const literal =
      /Aceptar propuesta|aceptó tu propuesta|¡Aceptaron tu propuesta!|Propuesta aceptada|Crear nueva propuesta|declinó la propuesta/gi;
    const text = (await page.locator('body').innerText()).replace(literal, '');
    expect(text.match(/.*propuesta.*/gi), where).toBeNull();
  };
  const create = async () => {
    await page.goto('/agreements/new?role=borrower');
    await fillLoan(page);
    await calculate(page);
    await page.getByLabel('Nombre del prestamista').fill('Daniela García');
    await press(page, 'Continuar al paso 2');
    await press(page, 'Continuar al paso 3');
    await expect(page.getByRole('heading', { name: 'Revisa tu solicitud' })).toBeVisible();
    return page.url().split('/').at(-2) ?? '';
  };

  const folio = await create();
  await check('review');
  await press(page, 'Compartir solicitud');
  await expect(dialog(page).locator('[data-share-url]')).toBeVisible();
  await check('share dialog');
  const path = await linkPath(page);
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Solicitud marcada como enviada.')).toBeVisible();
  await check('sent');
  await press(page, 'Cancelar acuerdo');
  await check('cancel dialog');
  await press(page, 'Volver');
  await page.goto(path);
  await check('own link');
  await page.goto(`/agreements/${folio}/counterparty`);
  await check('counterparty view');
  await answer(page, 'accept');
  await expect(page).toHaveURL(new RegExp(`/agreements/${folio}$`));
  await check('accepted');
  await follow(page, 'Ver resultado de la solicitud');
  await check('accepted result');
  await page.goto(path);
  await check('closed link');

  const other = await create();
  await press(page, 'Compartir solicitud');
  await press(page, 'Marcar como enviada');
  await expect(page.getByRole('button', { name: 'Reenviar acuerdo' })).toBeVisible();
  await press(page, 'Rechazar');
  await expect(page.getByRole('button', { name: 'Crear nueva propuesta' })).toBeVisible();
  await check('declined');
  await page.goto(`/agreements/${other}/result`);
  await check('declined result');
});

test('3. nothing is saved once another account signed in in another tab', async ({ page }) => {
  await signIn(page);
  await page.goto('/profile');
  await expect(page.getByLabel('Nombre(s)')).toHaveValue('Ana');
  await switchAccount(page);
  await page.getByLabel('Nombre(s)').fill('Otra');
  await press(page, 'Guardar perfil');
  await expect(page.getByText(/Tu sesión terminó/).first()).toBeVisible();
  expect(await page.evaluate((key) => sessionStorage.getItem(key), `yuntox.profile.${OTHER}`)).toBeNull();
});

test('7. who made a link is not told that it was shared with them', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');
  const path = await linkPath(page);
  const main = page.getByRole('main');
  const check = async () => {
    await expect(main.getByRole('link', { name: 'Ver mi acuerdo' })).toBeVisible();
    await expect(main).not.toContainText(/Te compartieron|quien te (la )?envió/);
    await expect(page).not.toHaveTitle(/Te compartieron/);
  };
  await page.goto(path);
  await check();
  await page.goBack();
  await page.evaluate((key) => {
    const [first, ...rest] = JSON.parse(localStorage.getItem(key) ?? '[]') as { version: number }[];
    localStorage.setItem(key, JSON.stringify([{ ...first, version: 2 }, ...rest]));
  }, `yuntox.agreements.v5.${PHONE}`);
  await page.goto(path);
  // One link per agreement: a new version keeps it, and its owner still reads its own summary.
  await expect(
    main.getByRole('heading', { level: 1, name: 'Tu liga de propuesta de préstamo' }),
  ).toBeVisible();
  await check();
});

test('8. the public header of who is signed in leads to the account', async ({ page }) => {
  const header = page.getByRole('navigation', { name: 'Principal' });
  await page.goto('/');
  await expect(header.getByRole('link', { name: 'Entrar' })).toBeVisible();
  await signIn(page);
  await page.goto('/');
  await expect(header.getByRole('link', { name: 'Ir a mi cuenta' })).toHaveAttribute('href', '/home');
  await expect(header.getByRole('link', { name: 'Entrar' })).toHaveCount(0);
  await expect(header.getByRole('link', { name: 'Crear cuenta' })).toHaveCount(0);
});

test('9 and 10. the profile asks once, and says the identity text is a draft', async ({ page }) => {
  await signIn(page);
  await page.goto('/profile');
  await expect(page.getByText(/Autorizaste el uso de tus datos de identidad/)).toBeVisible();
  await expect(page.getByText(/condiciones de demostración/)).toHaveCount(0);
  await expect(page.getByText(DRAFT)).toBeVisible();
  await page.context().clearCookies();
  await page.goto('/register');
  await expect(page.getByText(DRAFT)).toBeVisible();
});

test('10, 11 and 17. a new version is named, and the missing checkbox takes the focus', async ({ page }) => {
  await signIn(page);
  await page.evaluate((key) => {
    const records = JSON.parse(localStorage.getItem(key) ?? '[]') as { version: string }[];
    localStorage.setItem(key, JSON.stringify(records.map((record) => ({ ...record, version: '0.0' }))));
  }, `yuntox.consent.${PHONE}`);
  await page.goto('/agreements');
  await expect(page.getByText(DRAFT)).toBeVisible();
  await expect(page.getByRole('main')).toContainText(/cambiaron desde tu última aceptación/);
  await expect(page.getByRole('main')).toContainText(/Términos y condiciones: versión 0\.2 del 29/);
  await press(page, 'Aceptar y continuar');
  await expect(page.getByRole('alert').filter({ hasText: 'Acepta las condiciones' })).toBeVisible();
  await expect(page.getByLabel(/He leído y acepto/)).toBeFocused();
  // 14. Nothing of the account is shown before accepting.
  await expect(page.getByRole('link', { name: /^Avisos/ })).toHaveAccessibleName('Avisos');
});

test('11. the identity and the registration checkboxes take the focus too', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Número de celular').fill('5500000003');
  await page.getByLabel('Crea una contraseña').fill('Demo2026!');
  await press(page, 'Continuar');
  await expect(page.getByLabel(/He leído y acepto/)).toBeFocused();
  await page.getByLabel(/He leído y acepto/).check();
  await press(page, 'Continuar');
  await page.getByLabel('Código de verificación').fill('842915');
  await press(page, 'Verificar');
  await page.getByRole('link', { name: 'Completar mi perfil' }).click();
  await press(page, 'Guardar borrador');
  await expect(page.getByRole('alert').filter({ hasText: 'Sin esta autorización' })).toBeVisible();
  await expect(page.getByLabel(/Autorizo expresamente/)).toBeFocused();
});

test('15. the identity consent can be withdrawn, and its data are deleted', async ({ page }) => {
  await signIn(page);
  await page.goto('/profile');
  await press(page, 'Retirar mi autorización');
  await expect(dialog(page)).toContainText(/no podrás formalizar/i);
  await press(page, 'Retirar y borrar mis datos');
  await expect(page.getByLabel(/Autorizo expresamente/)).not.toBeChecked();
  await expect(page.getByLabel('RFC')).toHaveValue('');
  await expect(page.getByLabel('Nombre(s)')).toHaveValue('Ana');
  const stored = await page.evaluate(
    ([profile, consent]) => ({
      profile: JSON.parse(sessionStorage.getItem(profile) ?? '{}') as Record<string, unknown>,
      records: JSON.parse(localStorage.getItem(consent) ?? '[]') as {
        document: string;
        revokedAt?: string;
      }[],
    }),
    [`yuntox.profile.${PHONE}`, `yuntox.consent.${PHONE}`] as const,
  );
  expect(stored.profile).toMatchObject({ rfc: '', curp: '', birthDate: '', street: '', isComplete: false });
  expect(stored.records.find(({ document }) => document === 'identity')?.revokedAt).toBeTruthy();
});

test('16. the mail carries the invitation message', async ({ page }) => {
  await signIn(page);
  await openShare(page);
  await expect(dialog(page).getByRole('link', { name: 'Correo' })).toHaveAttribute(
    'href',
    /body=Hola%20.*te%20envi%C3%A9%20una%20propuesta%20de%20pr%C3%A9stamo%20por/,
  );
});

test('18. the legal texts have an index, and a link that cannot be read a heading', async ({ page }) => {
  for (const path of ['/terms', '/privacy']) {
    await page.goto(path);
    const links = page.getByRole('navigation', { name: 'Contenido' }).getByRole('link');
    const sections = await page
      .locator('main [id]:has(h2)')
      .evaluateAll((nodes) => nodes.map(({ id }) => id));
    expect(sections.length).toBeGreaterThan(1);
    expect(await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))).toEqual(
      sections.map((id) => `#${id}`),
    );
  }
  await page.evaluate(() => localStorage.setItem('yuntox.share-links', '{broken'));
  await page.goto(`/i/${'A'.repeat(22)}`);
  await expect(page.getByRole('heading', { level: 1, name: 'No pudimos abrir la liga' })).toBeVisible();
});

test('19. no word is cut in the list or in a notice at 360px with large text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signIn(page);
  await seedExamples(page);
  await page.goto('/agreements');
  await setTextSize(page, '200%');
  await expectNoHorizontalScroll(page);
  // Each agreement by itself: a heading with a styled first letter measures as two boxes.
  const links = page.getByRole('main').locator('li a');
  await expect(links.first()).toBeVisible();
  for (const link of await links.all()) expect(await brokenWords(link)).toEqual([]);

  await createDraft(page);
  await setTextSize(page, '200%');
  await share(page);
  const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'marcada como enviada' });
  await expect(toast).toBeVisible();
  await expectNoHorizontalScroll(page);
  expect(await brokenWords(toast)).toEqual([]);
  // The message takes the whole line under the icon, not the narrow column beside it.
  const message = await toast.locator('[data-content]').boundingBox();
  expect(message?.width).toBeGreaterThan(200);
});

for (const path of ['/i/%E0%A4%A', '/i/%', '/i/%zz', '/i/%C0%AF', '/i/%FF%FE', '/i/a%2']) {
  test(`20. a badly encoded link is not a server error (${path})`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.locator('body')).toContainText('No encontramos esta página');
  });
}
