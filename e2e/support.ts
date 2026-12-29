import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';
import { LEGAL_DOCUMENTS } from '../src/shared/domain/consent';
import { buildExampleAgreements } from '../src/features/agreements/data/example-agreements';
import { SAMPLE_PROFILE } from '../src/features/profile/data/sample-profile';

const PHONE = '5500000000';

/** The demo account has accepted the documents; asking for it is covered in legal.spec.ts. */
export async function seedConsent(page: Page, phone = PHONE): Promise<void> {
  const records = (Object.keys(LEGAL_DOCUMENTS) as (keyof typeof LEGAL_DOCUMENTS)[]).map((document) => ({
    document,
    version: LEGAL_DOCUMENTS[document].version,
    acceptedAt: new Date().toISOString(),
  }));
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    `yuntox.consent.${phone}`,
    JSON.stringify(records),
  ] as const);
}

export async function fillLogin(page: Page): Promise<void> {
  await seedConsent(page);
  await page.getByLabel('Número de celular').fill(PHONE);
  await page.getByLabel('Contraseña', { exact: true }).fill('Demo2026!');
}

/** Signs in with a complete profile, written where the browser keeps it. */
export async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  const profile = { ...SAMPLE_PROFILE, isComplete: true };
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
    `yuntox.agreements.v5.${PHONE}`,
    JSON.stringify(buildExampleAgreements(new Date())),
  ] as const);
  await page.reload();
}

export async function fillSigners(page: Page): Promise<void> {
  const people = page.getByLabel('Nombre completo');
  // count() does not wait, and nothing would be filled before the form is there.
  await people.first().waitFor();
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
      const { signers, documents } = request.postDataJSON() as {
        signers: { party: string; name: string }[];
        documents: string[];
      };
      session = {
        reference: 'fake',
        status: 'completed',
        documents: documents.map((type) => ({
          type,
          status: 'completed',
          signers: signers.map(({ party, name }) => ({ party, name, hasSigned: true })),
        })),
      };
    }
    await route.fulfill({ json: session });
  });
  await fillSigners(page);
  await press(page, 'Preparar firma con DIGID');
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible();
}

/** Words that a line break cuts in two. */
export const brokenWords = (scope: Locator) =>
  scope.evaluate((root) => {
    const broken: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('.sr-only')) continue;
      for (const { 0: word, index } of (node.textContent ?? '').matchAll(/\p{L}+/gu)) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        if (range.getClientRects().length > 1) broken.push(word);
      }
    }
    return broken;
  });

export const FICTITIOUS_PDF = {
  name: 'comprobante-ficticio.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 documento ficticio'),
};

export async function fillReferences(page: Page): Promise<void> {
  // The two contacts are folded until asked for.
  await page.getByRole('button', { name: 'Agregar referencias' }).click();
  for (const number of [1, 2]) {
    await page.getByLabel(`Nombre de la referencia ${number}`).fill(`Referencia ${number}`);
    await page.getByLabel(`Relación con la referencia ${number}`).selectOption('Amistad');
    await page.getByLabel(`WhatsApp de la referencia ${number} (10 dígitos)`).fill(`550000000${number}`);
  }
  await press(page, 'Guardar referencias');
  await expect(page.getByText('Documentación completa')).toBeVisible();
}

/** Delivers every file that is asked for, from the screen that links to the documents, and comes back. */
export async function deliverDocuments(page: Page): Promise<void> {
  const back = page.url();
  await page.getByRole('link', { name: 'Subir documentos' }).click();
  await page.waitForURL(/\/documents$/);
  const inputs = page.locator('input[aria-label^="Elegir archivo: "]');
  await expect(page.getByRole('heading', { name: 'Sube tus documentos' })).toBeVisible();
  const labels = await inputs.evaluateAll((found) =>
    found.map((input) => input.getAttribute('aria-label') ?? ''),
  );
  for (const label of labels) {
    await page.getByLabel(label, { exact: true }).setInputFiles(FICTITIOUS_PDF);
    const name = label.replace('Elegir archivo: ', '');
    await expect(page.getByRole('button', { name: `Ver ${name}` })).toBeVisible();
  }
  if (await page.getByRole('button', { name: 'Agregar referencias' }).isVisible()) await fillReferences(page);
  await page.goto(back);
}

/** Pays on the simulated provider page, from the screen that offers it, and comes back. */
export async function payService(page: Page): Promise<void> {
  const back = page.url();
  await page.getByRole('link', { name: 'Ir a pagar' }).click();
  await page.getByRole('button', { name: /^Continuar al pago/ }).click();
  await press(page, 'Simular pago aprobado');
  await expect(page.getByRole('heading', { name: 'Recibimos tu pago' })).toBeVisible();
  await page.goto(back);
}

export const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
/** Signing opens once every document was read to its end. */
export async function readDocuments(page: Page): Promise<void> {
  const ends = page.getByText('Fin del documento.');
  await expect(ends.first()).toBeAttached();
  for (const end of await ends.all()) await end.scrollIntoViewIfNeeded();
  await expect(page.getByText('Por leer')).toHaveCount(0);
}
/** The simulator says "Calcular"; the steps of an agreement, "Calcular desglose". */
export const calculate = (page: Page) => page.getByRole('button', { name: /^Calcular( desglose)?$/ }).click();
export const follow = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click();

/** What a person has to type before calculating. Fields of the other calculator are skipped. */
const LOAN = {
  'Monto del préstamo': '10000',
  '¿Cuántos pagos?': '12',
  'Interés total en pesos': '1500',
  '% de interés mensual': '2',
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
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await press(page, 'Continuar al paso 2');
  await expect(page.getByRole('heading', { name: '¿Qué nivel de seguridad necesitas?' })).toBeVisible();
}

export async function share(page: Page): Promise<void> {
  await press(page, 'Continuar al paso 3');
  await press(page, 'Compartir propuesta');
  await press(page, 'Marcar como enviada');
  await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
}

/** Answers from the view of who was invited, where every answer is confirmed. */
export async function answer(page: Page, decision: 'accept' | 'adjust' | 'decline') {
  const [button, confirm] = {
    accept: ['Aceptar propuesta', 'Sí, acepto la propuesta'],
    adjust: ['Solicitar ajustes', 'Sí, solicitar ajustes'],
    decline: ['Rechazar', 'Sí, rechazar'],
  }[decision] as [string, string];
  await press(page, button);
  await press(page, confirm);
}

export async function acceptAsCounterparty(page: Page): Promise<void> {
  await follow(page, 'Abrir vista de la contraparte');
  // The detail has a button with the same name until the new screen is there.
  await page.waitForURL(/\/counterparty$/);
  await answer(page, 'accept');
  await follow(page, 'Continuar a formalización');
  await page.waitForURL(/\/formalize$/);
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
