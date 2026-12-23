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
