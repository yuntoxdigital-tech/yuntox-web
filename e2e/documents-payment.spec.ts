import { expect, test, type Page } from '@playwright/test';
import {
  acceptAsCounterparty,
  createDraft,
  expectAccessible,
  expectNoHorizontalScroll,
  fillReferences,
  FICTITIOUS_PDF,
  press,
  share,
  signIn,
} from './support';

const SHOTS = process.env.SHOTS_DIR;

async function accepted(page: Page): Promise<string> {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Pagaré mercantil digital').check();
  await page.getByLabel('Referencias personales').check();
  await share(page);
  await acceptAsCounterparty(page);
  await expect(page.getByRole('link', { name: 'Subir documentos' })).toBeVisible();
  return new URL(page.url()).pathname.split('/')[2] ?? '';
}

/** Captured for review when a folder is given. */
async function capture(page: Page, name: string): Promise<void> {
  if (!SHOTS) return;
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${SHOTS}/${name}-${width}.png`, fullPage: true });
  }
  await page.setViewportSize(size);
}

async function expectUsable(page: Page): Promise<void> {
  await expectAccessible(page);
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  await page.setViewportSize({ width: 360, height: 800 });
  const style = await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await expectNoHorizontalScroll(page);
  await style.evaluate((node) => (node as HTMLStyleElement).remove());
  await page.setViewportSize(size);
}

test('documents are delivered, rejected and sent again', async ({ page }) => {
  const folio = await accepted(page);
  await capture(page, 'detail-accepted');
  await page.getByRole('link', { name: 'Subir documentos' }).click();
  await expect(
    page
      .getByRole('heading', { name: 'Confirma tus datos' })
      .or(page.getByRole('heading', { name: 'Sube tus documentos' })),
  ).toBeVisible();
  const confirm = page.getByRole('button', { name: 'Confirmar y continuar' });
  if (await confirm.isVisible()) await confirm.click();
  await capture(page, 'documents-empty');

  const input = page.getByLabel('Elegir archivo: Comprobante de domicilio');
  await input.setInputFiles({
    name: 'falso.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('<svg/>'),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'PDF' }).first()).toBeVisible();
  await input.setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('button', { name: 'Ver Comprobante de domicilio' })).toBeVisible();

  await fillReferences(page);
  await capture(page, 'documents-complete');
  await expectUsable(page);

  await page.getByRole('button', { name: 'Ver Comprobante de domicilio' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Descargar' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Rechazar' }).first().click();
  await page.getByLabel('Motivo del rechazo').fill('No se lee la fecha.');
  await press(page, 'Sí, rechazar');
  await expect(page.getByText('No se lee la fecha.')).toBeVisible();
  await capture(page, 'documents-rejected');
  await page.getByLabel('Elegir archivo: Comprobante de domicilio').setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByText('No se lee la fecha.')).toBeHidden();
  // Nothing is approved. Who reviews only reads and, if needed, rejects.
  await expect(page.getByRole('button', { name: 'Aprobar' })).toHaveCount(0);
  await expect(page.getByText('Cargado', { exact: true }).first()).toBeVisible();

  // Nothing of the files is left as text.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('documento ficticio');
  expect(folio).not.toBe('');
});

test('the service is paid once, from a link without session, and only the API says so', async ({
  page,
  context,
}) => {
  await accepted(page);
  await capture(page, 'detail-payment');
  const href = (await page.getByRole('link', { name: 'Ir a pagar' }).getAttribute('href')) ?? '';

  await press(page, 'Reenviar correo');
  await expect(page.getByRole('button', { name: 'Reenviar correo' })).toBeDisabled();

  await context.clearCookies();
  // Coming back from the provider is not a payment.
  await page.goto(`${href}?estado=exito`);
  await expect(page.getByRole('heading', { name: 'Estamos confirmando tu pago' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Continuar al pago/ })).toHaveCount(0);

  await page.goto(href);
  await expect(page.getByRole('heading', { name: 'Formaliza tu acuerdo' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/Daniela|Persona/);
  await capture(page, 'pay-pending');
  await expectUsable(page);
  await page.getByRole('button', { name: /^Continuar al pago/ }).click();
  await expect(page.getByRole('heading', { name: 'Página de pago de prueba' })).toBeVisible();
  await expect(page.locator('main input')).toHaveCount(0);
  await capture(page, 'pay-checkout');
  await expectUsable(page);
  await press(page, 'Simular pago rechazado');
  await expect(page.getByText('No terminaste el pago en esta página.')).toBeVisible();
  await page.getByRole('button', { name: /^Continuar al pago/ }).click();
  await press(page, 'Simular pago aprobado');
  await expect(page.getByRole('heading', { name: 'Recibimos tu pago' })).toBeVisible();
  await capture(page, 'pay-paid');
  await page.goto(`${href}/checkout`);
  await expect(page.getByRole('button', { name: 'Simular pago aprobado' })).toHaveCount(0);

  await page.goto(`/pay/${'A'.repeat(22)}`);
  await expect(page.getByRole('heading', { name: 'Esta liga no es válida' })).toBeVisible();
});
