import { expect, test } from '@playwright/test';
import { createDraft } from '@/features/agreements/domain/lifecycle';
import { calculateQuote } from '@/shared/domain/loan';
import { addDays, businessDate } from '@/shared/lib/dates';
import { expectAccessible, press } from '../support';
import { FakeApi } from './fake-api';

let api: FakeApi;
test.beforeEach(async () => {
  api = new FakeApi();
  await api.listen(4599);
});
test.afterEach(() => api.close());

/** The borrower never gets the link of the guarantor, and the API may know values this web does not. */
test('lists what it can read: an invitation without its link, and never an empty list for one value', async ({
  page,
}) => {
  const quote = calculateQuote({
    name: 'Préstamo con aval',
    principalCents: 1_000_000,
    interest: { method: 'fixed', amountCents: 0 },
    lateFee: { kind: 'daily', amountCents: 0 },
    frequency: 'monthly',
    customDays: 0,
    installmentCount: 2,
    startDate: businessDate(),
    firstPaymentDate: addDays(businessDate(), 31),
  });
  if (!quote.ok) throw new Error(quote.error);
  const draft = createDraft(
    'YTX-2099-00007',
    { role: 'borrower', counterpartyName: 'Daniela', quote: quote.value, safeguards: ['guarantor'] },
    new Date().toISOString(),
  );
  const invited = {
    ...draft,
    status: 'accepted' as const,
    progress: { ...draft.progress, guarantor: 'invited' as const, invitation: { sentOn: businessDate() } },
  };
  api.agreements = [invited, { ...draft, folio: 'YTX-2099-00008', status: 'onHold' as 'draft' }];
  await page.goto('/login');
  await page.getByLabel('Número de celular').fill('5512345678');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('Correcta1!');
  await press(page, 'Iniciar sesión');
  await page.waitForURL(/\/home$/);
  await page.goto('/agreements');
  await expect(page.getByText('Algunos de tus acuerdos no se pudieron mostrar.')).toBeVisible();
  await page.getByText('Prestatario', { exact: true }).click();
  await expect(page.getByText('YTX-2099-00007')).toBeVisible();
  await expect(page.getByText('YTX-2099-00008')).toHaveCount(0);
  await expectAccessible(page);
});
