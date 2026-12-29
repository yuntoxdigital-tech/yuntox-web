import { expect, type Page } from '@playwright/test';
import { SAMPLE_PROFILE } from '../src/features/profile/data/sample-profile';
import { FICTITIOUS_PDF, payService, press } from './support';
import { accept, name, openAs, OTHER, OWNER, share, THIRD } from './two-accounts';

export const AVAL_PASSWORD = 'Aval2026!';

/** The lender shares, the borrower accepts naming its guarantor, and the lender pays. */
export async function inviteGuarantor(
  page: Page,
  safeguards: readonly string[] = [],
): Promise<{ folio: string; invitation: string }> {
  const { path, folio } = await share(page, ['Aval - Obligado solidario', ...safeguards]);
  await openAs(page, OTHER, path);
  await name(page).fill('Daniela García');
  await page.getByLabel('Nombre completo del aval').fill('Persona Aval');
  await page.getByLabel('WhatsApp del aval (10 dígitos)').fill(THIRD);
  await page.getByLabel('Correo del aval').fill('aval@example.com');
  await accept(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Detalle del acuerdo' })).toBeVisible();
  // Backing a loan asks the borrower for its proof of address too.
  await openAs(page, OTHER, `/agreements/${folio}/documents`);
  await press(page, 'Confirmar y continuar');
  await deliverProof(page);
  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  await payService(page);
  await openAs(page, OTHER, `/agreements/${folio}`);
  const url = await page.locator('[data-guarantor-url]').innerText();
  return { folio, invitation: new URL(url).pathname };
}

/** Without a session, as whoever receives the link. */
export async function openInvitation(page: Page, invitation: string): Promise<void> {
  await page.context().clearCookies();
  await page.goto(invitation);
}

export async function confirmPhone(page: Page): Promise<void> {
  await page.getByLabel('Tu celular (10 dígitos)').fill(THIRD);
  await press(page, 'Enviar código');
  const code = await page.locator('[data-demo-code]').innerText();
  await page.getByLabel('Código de 6 dígitos').fill(code);
  await press(page, 'Confirmar código');
}

export async function acceptGuarantee(page: Page): Promise<void> {
  await page.getByLabel(/He leído con atención/).check();
  await press(page, 'Acepto ser aval');
}

export async function createAccount(page: Page): Promise<void> {
  await page.getByLabel('Crea una contraseña').fill(AVAL_PASSWORD);
  await page.getByLabel(/He leído y acepto/).check();
  await press(page, 'Crear cuenta y continuar');
  await page.waitForURL(/\/guarantor$/);
}

export async function completeProfile(page: Page): Promise<void> {
  const fields = {
    'Nombre(s)': 'Persona',
    'Apellido paterno': 'Aval',
    'Fecha de nacimiento': SAMPLE_PROFILE.birthDate,
    'Correo electrónico': 'aval@example.com',
    RFC: SAMPLE_PROFILE.rfc,
    CURP: SAMPLE_PROFILE.curp,
    'Calle y número': SAMPLE_PROFILE.street,
    Colonia: SAMPLE_PROFILE.neighborhood,
    'Código postal': SAMPLE_PROFILE.postalCode,
    'Ciudad o municipio': SAMPLE_PROFILE.city,
  };
  for (const [label, value] of Object.entries(fields))
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel('Estado', { exact: true }).selectOption(SAMPLE_PROFILE.state);
  // An account that already existed may have authorized it before.
  const consent = page.locator('input[name="identityConsent"]');
  if (await consent.count()) await consent.check();
  await press(page, 'Guardar y continuar');
}

export async function deliverProof(page: Page): Promise<void> {
  await page.getByLabel('Elegir archivo: Comprobante de domicilio').setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('button', { name: 'Ver Comprobante de domicilio' })).toBeVisible();
}

/** Everything the guarantor does, ending where the lender prepares the signature. */
export async function reachSignature(page: Page, safeguards: readonly string[] = []): Promise<string> {
  const { folio, invitation } = await inviteGuarantor(page, safeguards);
  await openInvitation(page, invitation);
  await confirmPhone(page);
  await acceptGuarantee(page);
  await createAccount(page);
  await completeProfile(page);
  await deliverProof(page);
  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  return folio;
}
