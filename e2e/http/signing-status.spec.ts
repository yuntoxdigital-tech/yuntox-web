import { expect, test, type Page } from '@playwright/test';
import {
  applyCommand,
  createDraft as draftOf,
  type AgreementCommand,
} from '@/features/agreements/domain/lifecycle';
import { SAMPLE_PROFILE } from '@/features/profile/data/sample-profile';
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

/** Accepted and paid, with a contract that the person who started still has to sign. */
function awaitingSignature() {
  const quoted = calculateQuote({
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
  if (!quoted.ok) throw new Error(quoted.error);
  const quote = quoted.value;
  const now = new Date().toISOString();
  let agreement = draftOf(
    'YTX-2099-00003',
    { role: 'lender', counterpartyName: 'Daniela', quote, safeguards: ['loanContract'] },
    now,
  );
  for (const command of [
    { type: 'send' },
    { type: 'accept', name: 'Daniela' },
    { type: 'payFee', method: 'card' },
  ] satisfies AgreementCommand[]) {
    const result = applyCommand(agreement, command, now);
    if (!result.ok) throw new Error(command.type);
    agreement = result.value;
  }
  return agreement;
}

async function openSigning(page: Page, agreement: ReturnType<typeof awaitingSignature>) {
  api.agreements = [agreement];
  api.profile = { ...SAMPLE_PROFILE, isComplete: true };
  api.signing = {
    state: 'pending',
    documents: [
      {
        id: 'loanContract',
        state: 'pending',
        signers: [
          {
            party: 'creator',
            name: 'Persona Propia',
            state: 'pending',
            signUrl: 'https://digid.example/own',
          },
          { party: 'counterparty', name: 'Daniela', state: 'signed' },
        ],
      },
    ],
  };
  await page.goto('/login');
  await page.getByLabel('Número de celular').fill('5512345678');
  await page.getByRole('textbox', { name: 'Contraseña' }).fill('Correcta1!');
  await press(page, 'Iniciar sesión');
  await page.waitForURL(/\/home$/);
  await page.goto(`/agreements/${agreement.folio}/formalize`);
}

test('follows the signing from the API: read first, and nothing is signed from the browser', async ({
  page,
}) => {
  const agreement = awaitingSignature();
  api.stored.set('unsigned', { type: 'application/pdf', bytes: Buffer.from('%PDF-1.4 ficticio') });
  api.unsigned = { loanContract: { url: 'http://localhost:4599/storage/unsigned' } };
  await openSigning(page, agreement);
  await expect(page.getByRole('heading', { name: 'Formaliza tu acuerdo' })).toBeVisible();
  await expect(page.getByText('Firmado', { exact: true })).toBeVisible();
  await expect(page.getByTitle('Contrato de mutuo con interés')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Firmar documento' })).toBeDisabled();
  // Only what the API registers opens the signature.
  api.unsigned = {
    loanContract: { url: 'http://localhost:4599/storage/unsigned', readAt: new Date().toISOString() },
  };
  await expect(page.getByRole('link', { name: /Firmar documento/ })).toHaveAttribute(
    'href',
    'https://digid.example/own',
    { timeout: 10_000 },
  );
  // The progress was asked for again and again; the file, once.
  expect(api.downloads).toBe(1);
  await expect(page.getByRole('button', { name: /Completar formalización|Preparar firma/ })).toHaveCount(0);
  await expectAccessible(page);
  expect(api.calls.filter(({ path }) => path.endsWith('/commands'))).toEqual([]);
});

test('never stands a sample document in for the unsigned one, and keeps signing closed without it', async ({
  page,
}) => {
  const agreement = awaitingSignature();
  await openSigning(page, agreement);
  await expect(page.getByText('El documento sin firmar todavía no está disponible.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Leer / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Firmar documento' })).toBeDisabled();
  await expect(page.getByRole('link', { name: /Firmar documento/ })).toHaveCount(0);
});
