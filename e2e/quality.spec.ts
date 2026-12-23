import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoHorizontalScroll, signIn } from './support';

const PUBLIC_PAGES = ['/', '/simulator', '/login', '/register', '/recover'];
const PRIVATE_PAGES = [
  '/home',
  '/profile',
  '/documents',
  '/agreements?role=lender',
  '/agreements/new',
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
    await page.getByRole('button', { name: 'Cargar ejemplos' }).click();
    await page.getByRole('button', { name: 'Quitar ejemplos' }).waitFor();
    for (const path of PRIVATE_PAGES) await check(path);
    expect(consoleErrors).toEqual([]);
  });
}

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
    await page.getByLabel('Monto del préstamo').fill('300000');
    await page.getByLabel('Financiera: tasa mensual').check();
    await page.getByRole('button', { name: 'Calcular' }).click();
    await page.getByLabel('Nombre de quien recibirá el préstamo').fill(LONG_NAME);
    await checkFit();
    await page.getByRole('button', { name: 'Continuar a respaldos' }).click();
    await page.getByRole('button', { name: 'Continuar a la revisión' }).click();
    await page.getByRole('heading', { name: 'Revisa tu propuesta' }).waitFor();
    await checkFit();
    await page.getByRole('button', { name: 'Compartir propuesta' }).click();
    await expectNoHorizontalScroll(page);

    await page.goto('/agreements');
    await page.getByRole('button', { name: 'Cargar ejemplos' }).click();
    await page.getByRole('button', { name: 'Quitar ejemplos' }).waitFor();
    await checkFit();
    await page.goto('/agreements/YTX-DEMO-00002');
    await page.getByRole('main').getByText('Vencida', { exact: true }).filter({ visible: true }).waitFor();
    await checkFit();
    await page.goto('/home');
    await page.getByRole('heading', { name: 'Acuerdos recientes' }).waitFor();
    await checkFit();
  });
}
