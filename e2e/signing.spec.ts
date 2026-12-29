import type { Server } from 'node:http';
import { expect, test } from '@playwright/test';
import { press, readDocuments, expectAccessible, expectNoHorizontalScroll, fillSigners } from './support';
import { digid, startDigid } from './fake-digid';
import { documentCases } from './signing-cases';
import { deadlineCases } from './signing-deadline-cases';
import { flowCases } from './signing-flow-cases';
import { CONTRACT, openSignatures, prepare, signatures, signatureUrl, signLink } from './signing-support';
import {
  acceptGuarantee,
  completeProfile,
  deliverProof,
  inviteGuarantor,
  reachSignature,
} from './guarantor-support';
import { openAs, OTHER, OWNER, THIRD } from './two-accounts';

const ORIGIN = 'http://localhost:4517';

let server: Server;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  server = await startDigid();
});
test.afterAll(() => server.close());
test.beforeEach(() => digid.reset());

documentCases();
deadlineCases();
flowCases();

test('the guarantor signs the single document, and each one sees only its own link', async ({ page }) => {
  const folio = await reachSignature(page);
  await expect(page.getByText('Usa solo datos ficticios')).toBeVisible();
  await fillSigners(page);
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await expect(page.getByRole('dialog', { name: 'Preparando la firma en DIGID…' })).toBeVisible();
  await expect(page.getByText('DIGID preparó la firma. Ya se puede firmar.')).toBeVisible();
  // The toast waits for the loader, and the focus goes to the step instead of getting lost.
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '3. Firmas' })).toBeFocused();
  await readDocuments(page);
  const links = page.getByRole('link', { name: /Firmar documento ?: .*como Persona/ });
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', signatureUrl(7, 1));
  expect(digid.documents).toHaveLength(1);
  await expect(page.getByRole('button', { name: 'Enviar por correo' })).toHaveCount(2);

  await openAs(page, THIRD, `/agreements/${folio}/formalize`);
  // The guarantor also marks its own box.
  await readDocuments(page);
  await expect(links).toHaveCount(0);
  await page.getByLabel(/certifico la autenticidad de mi firma/).check();
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', signatureUrl(7, 3));
  await expect(page.getByRole('button', { name: 'Enviar por correo' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancelar esta firma' })).toHaveCount(0);

  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  digid.signedCount = 1;
  await expect(page.getByText('DIGID confirmó la firma de Persona A.')).toBeVisible({ timeout: 8_000 });
  digid.signedCount = digid.names.length;
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
  await expect(page.getByRole('button', { name: 'Completar formalización' })).toBeEnabled();
});

test('a cancelled signature stops counting, and the three sign the new document', async ({ page }) => {
  const folio = await reachSignature(page);
  await prepare(page);
  digid.signedCount = 1;
  await expect(page.getByText('DIGID confirmó la firma de Persona A.')).toBeVisible({ timeout: 8_000 });

  digid.isCancelled = true;
  await page.reload();
  await expect(page.getByText('La firma se canceló y sus enlaces ya no funcionan.')).toBeVisible();
  await press(page, 'Preparar la firma de nuevo');
  digid.isCancelled = false;
  digid.signedCount = 0;
  digid.names = [];
  digid.documents = [];
  await prepare(page);
  await expect(signatures(page, 'Pendiente')).toHaveCount(3);
  await expect(signatures(page, 'Firmado')).toHaveCount(0);
  await page.goto(`/agreements/${folio}`);
  await expect(
    page.getByText('El documento anterior dejó de valer y sus firmas ya no cuentan'),
  ).toBeVisible();
});

test('the signed document is one for the three, and who borrowed confirms the money', async ({ page }) => {
  const folio = await reachSignature(page);
  await prepare(page);
  digid.signedCount = digid.names.length;
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
  await press(page, 'Completar formalización');
  await expect(page.getByRole('heading', { name: 'Contrato firmado' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Descargar/ })).toHaveCount(1);

  await openAs(page, OTHER, `/agreements/${folio}`);
  await page.getByRole('button', { name: 'Confirmar que recibí el dinero' }).click();
  await expect(page.getByText('Entrega registrada.')).toBeVisible();
  await page.goto('/notifications');
  await expect(page.getByText('Proceso concluido')).toBeVisible();
  await openAs(page, OWNER, '/notifications');
  await expect(page.getByText('Entrega del dinero confirmada')).toBeVisible();
  await openAs(page, THIRD, `/agreements/${folio}`);
  await expect(page.getByRole('heading', { name: 'Contrato firmado' })).toBeVisible();
});

test('the guarantor is told about its signature and goes back to its tab', async ({ page }) => {
  const folio = await reachSignature(page);
  await prepare(page);
  await openAs(page, THIRD, `/agreements/${folio}/formalize`);
  await expect(page.getByRole('heading', { name: 'Estado de intervinientes' })).toBeVisible();
  await expect(signatures(page, 'Pendiente')).toHaveCount(3);
  await expectAccessible(page);
  digid.signedCount = digid.names.length;
  await expect(page.getByText('Acuerdo firmado con éxito')).toBeVisible({ timeout: 8_000 });
  await expect(page).toHaveURL(/\/agreements\?role=guarantor$/);
});

test('a guarantor who signed and withdrew its authorization delivers again and it goes on', async ({
  page,
}) => {
  const folio = await reachSignature(page);
  await prepare(page);
  digid.signedCount = digid.names.length;
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
  await openAs(page, THIRD, `/agreements/${folio}/documents`);
  await page.goto('/profile');
  await press(page, 'Retirar mi autorización');
  await press(page, 'Retirar y borrar mis datos');
  await expect(page.getByRole('checkbox', { name: /Autorizo expresamente/ })).toBeVisible();
  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  await expect(page.getByRole('button', { name: 'Completar formalización' })).toHaveCount(0);

  // Only the session changes: seeding the consents again would give back the withdrawn one.
  await page.context().addCookies([{ name: 'yuntox_demo_account', value: THIRD, url: ORIGIN }]);
  await page.goto(`/agreements/${folio}/guarantor`);
  await completeProfile(page);
  await deliverProof(page);
  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  await press(page, 'Completar formalización');
  await expect(page.getByRole('heading', { name: 'Contrato firmado' })).toBeVisible();
});

test('a guarantor who already had an account goes on with it', async ({ page }) => {
  const { folio, invitation } = await inviteGuarantor(page);
  await openAs(page, THIRD, invitation);
  await acceptGuarantee(page);
  await page.getByRole('link', { name: 'Completar mis datos' }).click();
  await completeProfile(page);
  await deliverProof(page);
  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  await prepare(page);
  await expect(signatures(page, 'Pendiente')).toHaveCount(3);
});

test('a DIGID failure is explained and keeps what was typed', async ({ page }) => {
  await openSignatures(page);
  await fillSigners(page);
  digid.isDown = true;
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await expect(
    page.getByText('El servicio de DIGID no está disponible. Inténtalo de nuevo en unos minutos.'),
  ).toBeVisible();
  await expect(page.getByLabel('Correo').first()).toHaveValue('persona0@example.com');
  const failure = page.getByRole('listitem').filter({ hasText: 'No se pudo completar' });
  await failure.getByRole('button', { name: 'Cerrar aviso' }).click();
  await expect(failure).toHaveCount(0);

  digid.isDown = false;
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await page.getByRole('button', { name: 'Cancelar esta firma' }).click();
  digid.isDown = true;
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  // The toast must not stay behind the dialog, where nobody could close it.
  await failure.getByRole('button', { name: 'Cerrar aviso' }).click();
  await expect(failure).toHaveCount(0);

  digid.isDown = false;
  await page.getByRole('button', { name: 'Cancelar esta firma' }).click();
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  await expect(page.getByText('DIGID confirmó la cancelación de la firma.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preparar firma con DIGID' })).toBeVisible();
});

test('the notice of an ended session is readable on small screens and with large text', async ({ page }) => {
  await openSignatures(page);
  await fillSigners(page);
  await page.route('**/api/signing', (route) =>
    route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }),
  );
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  const notice = page.getByRole('listitem').filter({ hasText: 'Tu sesión terminó' });
  await expect(notice.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  // The button used to share the line and left the message 71px, or none at all with large text.
  const message = notice.getByText('Tu sesión terminó');
  for (const { width, rootSize } of [
    { width: 320, rootSize: '100%' },
    { width: 390, rootSize: '200%' },
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
    await expectNoHorizontalScroll(page);
    expect((await message.boundingBox())?.width).toBeGreaterThan(110);
  }
});

test('a document that ends elsewhere is explained before preparing another', async ({ page }) => {
  await openSignatures(page);
  await fillSigners(page);
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await readDocuments(page);
  await expect(signLink(page, CONTRACT, 'Persona A')).toBeVisible();

  digid.isDown = true;
  await expect(page.getByText('No pudimos actualizar el avance.')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible({
    timeout: 15_000,
  });

  digid.isDown = false;
  digid.isCancelled = true;
  await page.reload();
  await expect(page.getByText('La firma se canceló y sus enlaces ya no funcionan.')).toBeVisible();
  await page.getByRole('button', { name: 'Preparar la firma de nuevo' }).click();
  await expect(page.getByRole('button', { name: 'Preparar firma con DIGID' })).toBeVisible();
});

test('the signing routes reject forged requests and guessed documents', async ({ request }) => {
  const forged = await request.post('/api/signing', {
    headers: { origin: 'https://evil.example' },
    data: {},
  });
  expect(forged.status()).toBe(403);
  // On any domain: a site is its own origin whatever its address is.
  const domain = { host: 'yuntox.example', origin: 'https://yuntox.example' };
  const published = await request.post('/api/signing', { headers: domain, data: { folio: 'x' } });
  expect(await published.json()).toMatchObject({ type: 'invalid-signing-request' });
  const invalid = await request.post('/api/signing', { headers: { origin: ORIGIN }, data: { folio: 'x' } });
  expect(invalid.status()).toBe(422);
  const foreignDelete = await request.delete('/api/signing/7-1-2.guess?agreement=ended', {
    headers: { origin: 'https://evil.example' },
  });
  expect(foreignDelete.status()).toBe(403);
  expect((await request.get('/api/signing/7-1-2.guess')).status()).toBe(404);
  expect((await request.get('/api/signing/7-1-2.guess/package?document=loanContract')).status()).toBe(404);
  expect((await request.get('/api/signing/7-1-2.guess/package?document=other')).status()).toBe(422);
});
