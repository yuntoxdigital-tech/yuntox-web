import { expect, test, type Locator } from '@playwright/test';
import {
  createDraft,
  fillLoan,
  seedExamples,
  expectAccessible,
  expectNoHorizontalScroll,
  signIn,
} from './support';

const PUBLIC_PAGES = ['/', '/simulator', '/login', '/register', '/recover'];
const PRIVATE_PAGES = [
  '/home',
  '/profile',
  '/documents',
  '/agreements?role=lender',
  '/agreements/new',
  '/notifications',
  '/agreements/YTX-DEMO-00001',
  '/agreements/YTX-DEMO-00004/formalize',
  '/agreements/YTX-DEMO-00005/counterparty',
  '/agreements/YTX-DEMO-00008/edit',
];
const WIDTHS = [360, 768, 1024, 1440];

for (const width of WIDTHS) {
  test(`pages are accessible and fit at ${width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    const consoleErrors: string[] = [];
    page.on('console', (message) => message.type() === 'error' && consoleErrors.push(message.text()));
    page.on('pageerror', ({ message }) => consoleErrors.push(message));
    const check = async (path: string) =>
      test.step(path, async () => {
        await page.goto(path);
        await page.getByRole('heading', { level: 1 }).waitFor();
        await expectNoHorizontalScroll(page);
        await expectAccessible(page);
      });

    for (const path of PUBLIC_PAGES) await check(path);
    await signIn(page);
    await page.goto('/agreements');
    await seedExamples(page);
    for (const path of PRIVATE_PAGES) await check(path);
    expect(consoleErrors).toEqual([]);
  });
}

/** Pixels of the typed value that do not fit inside the field. */
const hiddenText = (field: Locator) =>
  field.evaluate((input: HTMLInputElement) => {
    const style = getComputedStyle(input);
    const context = document.createElement('canvas').getContext('2d');
    if (context) context.font = `${style.fontSize} ${style.fontFamily}`;
    const taken = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'] as const;
    const room = taken.reduce((width, side) => width - parseFloat(style[side]), input.offsetWidth);
    return Math.max(0, Math.ceil((context?.measureText(input.value).width ?? 0) - room));
  });

const LONG_NAME = 'Remodelación'.repeat(6);

for (const { width, rootSize } of [
  { width: 360, rootSize: '100%' },
  { width: 360, rootSize: '200%' },
  { width: 768, rootSize: '200%' },
]) {
  test(`long content fits at ${width}px with text at ${rootSize}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const checkFit = async () => {
      await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
      await expectNoHorizontalScroll(page);
    };
    await page.goto('/');
    await checkFit();

    await page.goto('/register');
    await checkFit();

    await signIn(page);
    await checkFit();
    await page.goto('/agreements/new');
    await page.getByLabel('Nombre del acuerdo (opcional)').fill(LONG_NAME);
    await page.getByLabel('Calculadora financiera').check();
    await fillLoan(page, { 'Monto del préstamo': '300000' });
    await checkFit();
    for (const label of ['Monto del préstamo', '¿Cuántos pagos?', '% de interés mensual'])
      expect(await hiddenText(page.getByLabel(label, { exact: true })), label).toBe(0);
    await page.getByRole('button', { name: 'Calcular' }).click();
    await page.getByLabel('Nombre del receptor del préstamo').fill(LONG_NAME);
    await checkFit();
    await page.getByRole('button', { name: 'Continuar al paso 2' }).click();
    await page.getByRole('button', { name: 'Continuar al paso 3' }).click();
    await page.getByRole('heading', { name: 'Vista preliminar de la propuesta' }).waitFor();
    await checkFit();
    await page.getByRole('button', { name: 'Compartir propuesta' }).click();
    await expectNoHorizontalScroll(page);

    await page.goto('/agreements');
    await seedExamples(page);
    await checkFit();
    await page.goto('/agreements/YTX-DEMO-00002');
    await page.getByRole('main').getByText('Vencida', { exact: true }).filter({ visible: true }).waitFor();
    await checkFit();
    await page.goto('/home');
    await page.getByRole('heading', { name: 'Acuerdos recientes' }).waitFor();
    await checkFit();
  });
}

test('a badly encoded address shows the not found page', async ({ page }) => {
  await signIn(page);
  const response = await page.goto('/agreements/%E0%A4%A');
  expect(response?.status()).toBe(404);
  await expect(page.getByText('No encontramos esta página')).toBeVisible();
});

test('copying the message answers inside the dialog', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await signIn(page);
  await createDraft(page);
  await page.getByRole('button', { name: 'Continuar al paso 3' }).click();
  await page.getByRole('button', { name: 'Compartir propuesta' }).click();
  const dialog = page.getByRole('dialog', { name: 'Comparte tu propuesta' });
  await dialog.getByRole('button', { name: 'Copiar mensaje' }).click();
  await expect(dialog.getByRole('status')).toHaveText('Mensaje copiado.');
});

test('the labels of the bottom bar do not touch at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await signIn(page);
  const labels = page
    .getByRole('navigation', { name: 'Principal' })
    .filter({ visible: true })
    .locator('a span');
  const boxes = await labels.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().toJSON()),
  );
  expect(boxes).toHaveLength(5);
  for (let index = 1; index < boxes.length; index += 1)
    expect(boxes[index].left - boxes[index - 1].right).toBeGreaterThanOrEqual(4);
});
