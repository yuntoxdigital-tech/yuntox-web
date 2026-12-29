import { expect, test } from '@playwright/test';
import { applyCommand, createDraft, type AgreementCommand } from '@/features/agreements/domain/lifecycle';
import type { Agreement } from '@/features/agreements/domain/types';
import { calculateQuote } from '@/shared/domain/loan';
import { addDays, businessDate } from '@/shared/lib/dates';
import { expectAccessible, FICTITIOUS_PDF, press } from '../support';
import { FakeApi } from './fake-api';

const API_PORT = 4599;
const FOLIO = 'YTX-2099-00002';
let api: FakeApi;

test.describe.configure({ mode: 'serial' });
test.beforeEach(async () => {
  api = new FakeApi();
  await api.listen(API_PORT);
});
test.afterEach(() => api.close());

/** Who asks for the loan started it: the same account delivers the documents and pays. */
function accepted(): Agreement {
  const quote = calculateQuote({
    name: 'Préstamo personal',
    principalCents: 1_000_000,
    interest: { method: 'fixed', amountCents: 150_000 },
    lateFee: { kind: 'daily', amountCents: 1_000 },
    frequency: 'monthly',
    customDays: 0,
    installmentCount: 12,
    startDate: businessDate(),
    firstPaymentDate: addDays(businessDate(), 31),
  });
  if (!quote.ok) throw new Error(quote.error);
  const now = new Date().toISOString();
  let agreement = createDraft(
    FOLIO,
    { role: 'borrower', counterpartyName: 'Daniela', quote: quote.value, safeguards: ['proofOfAddress'] },
    now,
  );
  for (const command of [{ type: 'send' }, { type: 'accept' }] as AgreementCommand[]) {
    const result = applyCommand(agreement, command, now);
    if (!result.ok) throw new Error(command.type);
    agreement = result.value;
  }
  return agreement;
}

test('a file goes to the temporary address, and the payment page only believes the API', async ({
  page,
  context,
}) => {
  api.agreements = [accepted()];
  await page.goto('/login');
  await page.getByLabel('Número de celular').fill('5512345678');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('Correcta1!');
  await press(page, 'Iniciar sesión');
  await page.waitForURL(/\/home$/);

  await page.goto(`/agreements/${FOLIO}/documents`);
  await press(page, 'Confirmar y continuar');
  await page.getByLabel('Elegir archivo: Comprobante de domicilio').setInputFiles(FICTITIOUS_PDF);
  await expect(page.getByRole('button', { name: 'Ver Comprobante de domicilio' })).toBeVisible();
  expect(api.stored.get('file-1')?.bytes.toString()).toBe(FICTITIOUS_PDF.buffer.toString());
  await expect(page.getByText('Demostración')).toHaveCount(0);
  // A PDF is not downloaded to draw its icon.
  expect(api.downloads).toBe(0);
  await page.getByRole('button', { name: 'Ver Comprobante de domicilio' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Descargar' })).toBeVisible();
  // Coming back to the tab does not download it again.
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  // A second download would start with that event, so it would be counted after another round trip.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ver Comprobante de domicilio' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Descargar' })).toBeVisible();
  expect(api.downloads).toBe(1);
  await expectAccessible(page);

  await context.clearCookies();
  await page.goto(`/pay/${'B'.repeat(22)}?estado=exito`);
  await expect(page.getByRole('heading', { name: 'Estamos confirmando tu pago' })).toBeVisible();
  api.confirmPayment();
  await expect(page.getByRole('heading', { name: 'Recibimos tu pago' })).toBeVisible({
    timeout: 10_000,
  });
  const checkout = await page.goto(`/pay/${'B'.repeat(22)}/checkout`);
  expect(checkout?.status()).toBe(404);
});
