import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { buildExampleAgreements } from '../src/features/agreements/data/example-agreements';
import { SAMPLE_PROFILE } from '../src/features/profile/data/sample-profile';

const PHONE = '5500000000';

export async function fillLogin(page: Page): Promise<void> {
  await page.getByLabel('Número de celular').fill(PHONE);
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo2026!');
}

/** Signs in with a complete profile, written where the browser keeps it. */
export async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  const profile = { ...SAMPLE_PROFILE, accepted: true, isComplete: true };
  await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), [
    `yuntox.profile.${PHONE}`,
    JSON.stringify(profile),
  ] as const);
  await fillLogin(page);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
}

/** Agreements in every state, some of them months old. Nobody could create them through the screens. */
export async function seedExamples(page: Page): Promise<void> {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    `yuntox.agreements.v4.${PHONE}`,
    JSON.stringify(buildExampleAgreements(new Date())),
  ] as const);
  await page.reload();
}

export async function fillSigners(page: Page): Promise<void> {
  const people = page.getByLabel('Nombre completo');
  for (let index = 0; index < (await people.count()); index += 1) {
    await people.nth(index).fill(`Persona ${'ABC'[index]}`);
    await page.getByLabel('Correo').nth(index).fill(`persona${index}@example.com`);
  }
}

/** Everybody signs at once. The conversation with DIGID is covered in signing.spec.ts. */
export async function signWithDigid(page: Page): Promise<void> {
  let session = {};
  await page.route(/\/api\/signing/, async (route) => {
    const request = route.request();
    if (request.method() === 'POST') {
      const { signers } = request.postDataJSON() as { signers: { party: string; name: string }[] };
      session = {
        reference: 'fake',
        status: 'completed',
        signers: signers.map(({ party, name }) => ({
          party,
          name,
          signUrl: 'https://digid.example/firma',
          hasSigned: true,
        })),
      };
    }
    await route.fulfill({ json: session });
  });
  await fillSigners(page);
  await press(page, 'Preparar firma con DIGID');
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible();
}

export const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
export const follow = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click();

/** What a person has to type before calculating. Fields of the other calculator are skipped. */
const LOAN = {
  'Monto del préstamo': '10000',
  '¿Cuántos pagos?': '12',
  'Interés total en pesos': '1500',
  'Tasa mensual': '2',
  'Por cada día de atraso': '10',
};

export async function fillLoan(page: Page, changes: Partial<typeof LOAN> = {}): Promise<void> {
  await page.getByRole('textbox', { name: 'Monto del préstamo' }).waitFor();
  for (const [name, value] of Object.entries({ ...LOAN, ...changes })) {
    const field = page.getByRole('textbox', { name, exact: true });
    if (await field.count()) await field.fill(value);
  }
}

export async function createDraft(page: Page): Promise<void> {
  await page.goto('/agreements/new');
  await fillLoan(page);
  await press(page, 'Calcular');
  await page.getByLabel('Nombre de quien recibirá el préstamo').fill('Daniela García');
  await press(page, 'Continuar a respaldos');
  await expect(page.getByRole('heading', { name: '¿Qué respaldos necesitas?' })).toBeVisible();
}

export async function share(page: Page): Promise<void> {
  await press(page, 'Continuar a la revisión');
  await press(page, 'Compartir propuesta');
  await press(page, 'Marcar como enviada');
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
