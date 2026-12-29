import { expect, test } from '@playwright/test';
import {
  acceptGuarantee,
  completeProfile,
  confirmPhone,
  createAccount,
  deliverProof,
  inviteGuarantor,
  openInvitation,
} from './guarantor-support';
import { expectAccessible, expectNoHorizontalScroll, press, signWithDigid } from './support';
import { openAs, OTHER, OWNER, THIRD } from './two-accounts';

test('three accounts: the guarantor is invited, accepts, delivers and the loan is formalized', async ({
  page,
}) => {
  const { folio, invitation } = await inviteGuarantor(page);

  // Before the phone is confirmed, nothing about the loan or the people.
  await openInvitation(page, invitation);
  await expect(page.getByRole('heading', { name: 'Confirma que eres tú' })).toBeVisible();
  const body = page.locator('body');
  for (const secret of ['10,000', 'Daniela', folio, THIRD]) await expect(body).not.toContainText(secret);
  await expectAccessible(page);

  await confirmPhone(page);
  await expect(page.getByRole('heading', { name: /te pidió ser su aval/ })).toBeVisible();
  await expect(page.getByLabel(/He leído con atención/)).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Acepto ser aval' })).toBeDisabled();
  await press(page, 'Ver detalle del acuerdo');
  const detail = page.getByRole('dialog', { name: 'Detalle del acuerdo' });
  await expect(detail.getByRole('table')).toBeVisible();
  await expect(detail.getByRole('button', { name: /Ver \d+ más|Ver todos/ })).toHaveCount(0);
  await press(page, 'Regresar');
  await expectAccessible(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await expectNoHorizontalScroll(page);
  await acceptGuarantee(page);
  await createAccount(page);
  await completeProfile(page);
  await expectNoHorizontalScroll(page);
  await deliverProof(page);
  await expectAccessible(page);

  // Each one reads its own: the parties get neither the proof nor the identity data.
  await openAs(page, OTHER, `/agreements/${folio}`);
  await expect(page.getByText('Aceptó').first()).toBeVisible();
  await expect(page.getByText('comprobante-ficticio.pdf')).toHaveCount(0);

  await openAs(page, OWNER, `/agreements/${folio}/formalize`);
  await signWithDigid(page);
  await press(page, 'Completar formalización');

  await openAs(page, THIRD, '/agreements?role=guarantor');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await page.getByRole('main').getByRole('listitem').getByRole('link').first().click();
  await expect(page.getByText(/Participas como aval ·/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Este acuerdo requiere' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Regresar' })).toBeVisible();
});

test('the guarantor says no and the borrower proposes another person', async ({ page }) => {
  const { folio, invitation } = await inviteGuarantor(page);
  await openInvitation(page, invitation);
  await confirmPhone(page);
  await press(page, 'No puedo ser aval');
  await page.getByLabel('Necesito más información').check();
  await press(page, 'Sí, no puedo');
  await expect(page.getByRole('heading', { name: 'La invitación ya no está activa' })).toBeVisible();

  await openAs(page, OTHER, `/agreements/${folio}`);
  await expect(page.getByText('Rechazó').first()).toBeVisible();
  await page.getByLabel('Nombre completo del aval propuesto').fill('Otra Persona');
  await page.getByLabel('WhatsApp del aval propuesto (10 dígitos)').fill('5500000013');
  await page.getByLabel('Correo del aval propuesto').fill('otra@example.com');
  await press(page, 'Proponer otro aval');
  await expect(page.getByText('Invitado', { exact: true }).first()).toBeVisible();

  await openInvitation(page, invitation);
  await expect(page.getByRole('heading', { name: 'Esta liga no funciona' })).toBeVisible();
});
