import { expect, type Page } from '@playwright/test';
import { DIGID_PORT } from './fake-digid';
import { deliverDocuments, fillSigners, payService, press, seedExamples, signIn } from './support';

export const FOLIO = 'YTX-DEMO-00004';
export const CONTRACT = 'Contrato de mutuo con interés';
export const NOTE = 'Pagaré mercantil digital';

/** The accepted example, with its evidence validated and the service paid. */
export async function openSignatures(page: Page): Promise<void> {
  await signIn(page);
  await page.goto('/agreements');
  await seedExamples(page);
  await page.goto(`/agreements/${FOLIO}/formalize`);
  await deliverDocuments(page);
  await payService(page);
}

/** The action of a document for whoever is looking. */
export const signLink = (page: Page, label: string, person = 'Persona') =>
  page.getByRole('link', { name: new RegExp(`Firmar documento ?: ${label}, como ${person}`) });

export const signatureUrl = (document: number, signatory: number) =>
  `http://localhost:${DIGID_PORT}/firma/${document}/${signatory}`;

/** Who started prepares what everybody signs. */
export async function prepare(page: Page): Promise<void> {
  await fillSigners(page);
  await press(page, 'Preparar firma con DIGID');
  await expect(page.getByText('DIGID preparó la firma. Ya se puede firmar.')).toBeVisible();
}

export const signatures = (page: Page, state: 'Firmado' | 'Pendiente') =>
  page.getByRole('main').getByRole('listitem').getByText(state, { exact: true });
