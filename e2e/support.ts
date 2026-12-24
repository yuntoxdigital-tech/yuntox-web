import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Usar cuenta de prueba' }).click();
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
}

export const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
export const follow = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click();

export async function createDraft(page: Page): Promise<void> {
  await page.goto('/agreements/new');
  await press(page, 'Calcular');
  await page.getByLabel('Nombre de quien recibirá el préstamo').fill('Daniela García');
  await press(page, 'Continuar a respaldos');
  await expect(page.getByRole('heading', { name: '¿Qué respaldos necesitas?' })).toBeVisible();
}

export async function share(page: Page): Promise<void> {
  await press(page, 'Continuar a la revisión');
  await press(page, 'Compartir propuesta');
  await press(page, 'Simular envío por WhatsApp');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
}

export async function acceptAsCounterparty(page: Page): Promise<void> {
  await follow(page, 'Abrir vista de la contraparte');
  await page.getByLabel(/Revisé las condiciones/).check();
  await press(page, 'Aceptar propuesta');
  await follow(page, 'Continuar a formalización');
}

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
}

export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(async () => {
    // Styles added by a test reach the layout one frame later, even with reduced motion.
    await document.fonts.ready;
    for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
}
