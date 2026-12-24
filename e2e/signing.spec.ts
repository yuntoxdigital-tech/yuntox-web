import { createServer, type Server } from 'node:http';
import { expect, test, type Page } from '@playwright/test';
import {
  acceptAsCounterparty,
  createDraft,
  expectAccessible,
  expectNoHorizontalScroll,
  share,
  signIn,
} from './support';

const DIGID_PORT = 4598;
const ORIGIN = 'http://localhost:4517';
const FOLIO = 'YTX-DEMO-00004';
const SIGNED = 3;
const WAITING = 1;

let digid: Server;
let names: string[] = [];
let signedCount = 0;
let isDown = false;
let isCancelled = false;
let invitations: unknown[] = [];

function documentStatus(): string {
  if (isCancelled) return 'Cancelado';
  return signedCount >= names.length ? 'Completado' : 'En proceso de firma';
}

function answer(path: string, body: string): unknown {
  if (path.endsWith('save_signatory'))
    return { Data: { id: names.push((JSON.parse(body) as { Name: string }).Name) } };
  if (path.endsWith('create_doc')) return { IdDocumento: 7 };
  if (path.endsWith('request_sign')) invitations.push(JSON.parse(body));
  if (!path.endsWith('info_document')) return { success: true };
  return {
    document: { id: 7, status: documentStatus() },
    signatories: names.map((name, index) => ({
      id: index + 1,
      name,
      url_sign: `http://localhost:${DIGID_PORT}/firma/${index + 1}`,
      status: index < signedCount ? SIGNED : WAITING,
    })),
  };
}

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  digid = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const path = (request.url ?? '').split('?')[0] ?? '';
    if (path.includes('/signature/download/')) {
      response.writeHead(200, { 'Content-Type': 'application/zip' }).end('PK');
      return;
    }
    response.writeHead(isDown ? 500 : 200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(isDown ? {} : answer(path, body)));
  });
  await new Promise<void>((resolve) => digid.listen(DIGID_PORT, resolve));
});
test.afterAll(() => digid.close());
test.beforeEach(() => {
  names = [];
  signedCount = 0;
  isDown = false;
  isCancelled = false;
  invitations = [];
});

/** Presses every button with that name. Fails when there is none, so no step is skipped in silence. */
async function pressAll(page: Page, name: string): Promise<void> {
  const buttons = page.getByRole('button', { name, exact: true });
  await buttons.first().waitFor();
  for (let left = await buttons.count(); left > 0; left -= 1) {
    await buttons.first().click();
    await expect(buttons).toHaveCount(left - 1);
  }
}

/** The accepted example, with its evidence validated and the service paid. */
async function openSignatures(page: Page): Promise<void> {
  await signIn(page);
  await page.goto('/agreements');
  await page.getByRole('button', { name: 'Cargar ejemplos' }).click();
  await expect(page.getByRole('button', { name: 'Quitar ejemplos' })).toBeVisible();
  await page.goto(`/agreements/${FOLIO}/formalize`);
  for (const step of ['Adjuntar muestra', 'Simular validación', 'Simular pago']) await pressAll(page, step);
}

async function fillSigners(page: Page): Promise<void> {
  const people = page.getByLabel('Nombre completo');
  for (let index = 0; index < (await people.count()); index += 1) {
    await people.nth(index).fill(`Persona ${'ABC'[index]}`);
    await page.getByLabel('Correo').nth(index).fill(`persona${index}@example.com`);
  }
}

test('people sign with DIGID and the agreement records it', async ({ page }) => {
  await openSignatures(page);
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await expect(page.getByText('Escribe un correo válido.').first()).toBeVisible();
  await fillSigners(page);
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();

  const link = page.getByRole('link', { name: /Firmar como Persona A/ });
  await expect(link).toHaveAttribute('href', `http://localhost:${DIGID_PORT}/firma/1`);
  await page.getByRole('button', { name: 'Enviar por correo' }).first().click();
  await expect(page.getByText('DIGID aceptó la solicitud de correo para Persona A.')).toBeVisible();
  expect(invitations).toEqual([expect.objectContaining({ IdDocument: 7, IdSign: 1, email: true })]);
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await expectNoHorizontalScroll(page);

  await page.reload();
  await expect(link).toBeVisible();
  signedCount = names.length;
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar documento firmado' }).click();
  expect((await download).suggestedFilename()).toBe(`YUNTOX-${FOLIO}-firmado.zip`);
  await page.getByRole('button', { name: 'Completar formalización' }).click();
  await expect(page.getByRole('button', { name: 'Confirmar entrega del dinero' })).toBeVisible();
});

test('the guarantor signs the same document', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Aval solidario').check();
  await share(page);
  await acceptAsCounterparty(page);
  for (const step of [
    'Adjuntar muestra',
    'Simular validación',
    'Simular pago',
    'Invitar aval',
    'Simular aceptación',
  ])
    await pressAll(page, step);
  await expect(page.getByText('Usa solo datos ficticios')).toBeVisible();
  await fillSigners(page);
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await expect(page.getByRole('dialog', { name: 'Creando el documento en DIGID…' })).toBeVisible();
  await expect(page.getByText('DIGID creó el documento. Ya se puede firmar.')).toBeVisible();
  // The toast waits for the loader, and the focus goes to the step instead of getting lost.
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '3. Firmas' })).toBeFocused();
  await expect(page.getByRole('link', { name: /Firmar como Persona/ })).toHaveCount(3);
  signedCount = 1;
  await expect(page.getByText('DIGID confirmó la firma de Persona A.')).toBeVisible({ timeout: 8_000 });
  signedCount = names.length;
  await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
  await expect(page.getByRole('button', { name: 'Completar formalización' })).toBeEnabled();
});

test('a DIGID failure is explained and keeps what was typed', async ({ page }) => {
  await openSignatures(page);
  await fillSigners(page);
  isDown = true;
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await expect(
    page.getByText('El servicio de DIGID no está disponible. Inténtalo de nuevo en unos minutos.'),
  ).toBeVisible();
  await expect(page.getByLabel('Correo').first()).toHaveValue('persona0@example.com');
  const failure = page.getByRole('listitem').filter({ hasText: 'No se pudo completar' });
  await failure.getByRole('button', { name: 'Cerrar aviso' }).click();
  await expect(failure).toHaveCount(0);

  isDown = false;
  await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
  await page.getByRole('button', { name: 'Cancelar esta firma' }).click();
  isDown = true;
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  // The toast must not stay behind the dialog, where nobody could close it.
  await failure.getByRole('button', { name: 'Cerrar aviso' }).click();
  await expect(failure).toHaveCount(0);

  isDown = false;
  await page.getByRole('button', { name: 'Cancelar esta firma' }).click();
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  await expect(page.getByText('DIGID confirmó la cancelación del documento.')).toBeVisible();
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
  await expect(page.getByRole('link', { name: /Firmar como Persona A/ })).toBeVisible();

  isDown = true;
  await expect(page.getByText('No pudimos actualizar el avance.')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Prefiero simular las firmas' })).toBeVisible({
    timeout: 15_000,
  });

  isDown = false;
  isCancelled = true;
  await page.reload();
  await expect(page.getByText('El documento se canceló y sus enlaces ya no funcionan.')).toBeVisible();
  await page.getByRole('button', { name: 'Preparar otro documento' }).click();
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
  expect((await request.get('/api/signing/7-1-2.guess')).status()).toBe(404);
  expect((await request.get('/api/signing/7-1-2.guess/package')).status()).toBe(404);
});
