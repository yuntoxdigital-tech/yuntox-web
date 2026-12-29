import { expect, test, type Page } from '@playwright/test';
import { stored } from './steps-support';
import {
  createDraft,
  expectAccessible,
  expectNoHorizontalScroll,
  follow,
  press,
  seedExamples,
  share,
  signIn,
  deliverDocuments,
} from './support';

const main = (page: Page) => page.getByRole('main');
const COST = /costo|cobro|pago del servicio|\$199/i;

/** Rewrites the only saved agreement, for what would take days or another account. */
async function rewrite(page: Page, changes: Record<string, unknown>): Promise<void> {
  await page.evaluate((extra) => {
    const key = 'yuntox.agreements.v5.5500000000';
    const [first] = JSON.parse(localStorage.getItem(key) ?? '[]') as object[];
    localStorage.setItem(key, JSON.stringify([{ ...first, ...extra }]));
  }, changes);
  await page.reload();
}

async function shared(page: Page): Promise<string> {
  await signIn(page);
  await createDraft(page);
  await share(page);
  return String((await stored(page))[0]?.folio);
}

test('a trust agreement is active when accepted, with its documents pending', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Referencias personales').check();
  await share(page);
  await press(page, 'Aceptar propuesta');
  await expect(
    page.getByRole('heading', { name: /Daniela García debe pagar la cuota 1 de 12/ }),
  ).toBeVisible();
  await expect(main(page).getByRole('region', { name: 'Este acuerdo requiere' })).toContainText(
    '0 de 1 listos',
  );
  await deliverDocuments(page);
  await expect(main(page).getByRole('region', { name: 'Este acuerdo requiere' })).toContainText(
    '1 de 1 listos',
  );
  await expect(page.getByRole('button', { name: 'Marcar con atraso' })).toHaveCount(0);

  await follow(page, 'Ver resultado de la propuesta');
  await expect(page.getByRole('heading', { name: '¡Aceptaron tu propuesta!' })).toBeVisible();
  await expect(main(page)).toContainText('el acuerdo ya está activo');
  await expect(main(page)).not.toContainText(COST);
});

test('a rejected proposal is cancelled, and a new one starts blank or with the same data', async ({
  page,
}) => {
  const folio = await shared(page);
  await press(page, 'Rechazar');
  await expect(page.getByRole('heading', { name: /Daniela García no aceptó el/ })).toBeVisible();
  const history = main(page).getByRole('region', { name: 'Historial' });
  await expect(history.getByRole('listitem').filter({ hasText: 'La contraparte no aceptó' })).toContainText(
    /Daniela García · \d{2} \S+ \d{4}/,
  );

  await follow(page, 'Ver resultado de la propuesta');
  await expect(page.getByRole('heading', { name: 'Solicitud no aceptada' })).toBeVisible();
  await expect(main(page)).toContainText('No se generaron registros formales');
  await expect(main(page)).toContainText('Cancelado');
  await expect(main(page)).not.toContainText(COST);
  await press(page, 'Usar los datos anteriores');
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue(/^10000/);

  await page.goto(`/agreements/${folio}/result`);
  await press(page, 'Crear nueva propuesta');
  await expect(page.getByLabel('Monto del préstamo', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Nombre del receptor del préstamo')).toHaveValue('');
});

test('shows the adjustments and the cancellation on the same screen', async ({ page }) => {
  const folio = await shared(page);
  await press(page, 'Solicitar ajustes');
  await page.goto(`/agreements/${folio}/result`);
  await expect(page.getByRole('heading', { name: 'Ajustes solicitados' })).toBeVisible();
  await follow(page, 'Modificar propuesta');
  await expect(page).toHaveURL(/\/edit$/);
  await page.goto(`/agreements/${folio}`);
  await press(page, 'Cancelar acuerdo');
  await press(page, 'Sí, cancelar');
  await follow(page, 'Ver resultado de la propuesta');
  await expect(main(page)).toContainText('Cancelaste esta propuesta');
});

test('a proposal without an answer for 30 days is cancelled, not before', async ({ page }) => {
  const folio = await shared(page);
  const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  await rewrite(page, { updatedAt: daysAgo(15) });
  await expect(page.getByRole('heading', { name: /Enviado, espera aceptación/ })).toBeVisible();
  await rewrite(page, { updatedAt: daysAgo(31) });
  await expect(page.getByRole('heading', { name: /Venció sin respuesta el/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancelar acuerdo' })).toHaveCount(0);
  await page.goto(`/agreements/${folio}/result`);
  await expect(main(page)).toContainText('superó los 30 días sin respuesta');
});

test('who did not start the agreement gets no result screen, and the borrower confirms the money', async ({
  page,
}) => {
  const folio = await shared(page);
  await rewrite(page, { status: 'formalized', isInitiator: false, role: 'borrower' });
  await page.goto(`/agreements/${folio}/result`);
  await expect(page.getByRole('heading', { name: 'Este paso ya no está disponible' })).toBeVisible();
  await page.goto(`/agreements/${folio}`);
  await expect(
    page.getByRole('heading', { name: 'Te toca confirmar que recibiste el dinero' }),
  ).toBeVisible();
  await press(page, 'Confirmar que recibí el dinero');
  await expect(page.getByRole('heading', { name: /Te toca pagar la cuota 1 de 12/ })).toBeVisible();
});

test('an agreement marked as late by hand is still read as late', async ({ page }) => {
  await shared(page);
  await rewrite(page, { status: 'late' });
  await expect(page.getByRole('heading', { name: /Marcado con atraso/ })).toBeVisible();
});

test('counts the agreements of each month and keeps the cancelled ones legible', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await seedExamples(page);
  await expect(page.getByRole('heading', { name: /· \d+ acuerdos?$/ }).first()).toBeVisible();
  await page.getByLabel(/^Cancelado \(1\)/).check();
  await expect(page.getByRole('link', { name: /Traspaso de local comercial/ })).toContainText(
    'Solicitud declinada el',
  );
  await expectAccessible(page);
});

for (const [width, rootSize] of [
  [360, '200%'],
  [1440, '100%'],
] as const) {
  test(`the result and the detail fit ${width} px with text at ${rootSize}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const folio = await shared(page);
    await press(page, 'Rechazar');
    for (const path of [`/agreements/${folio}`, `/agreements/${folio}/result`, '/agreements']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    }
  });
}
