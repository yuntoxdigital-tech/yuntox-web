import { expect, test } from '@playwright/test';
import { digid } from './fake-digid';
import { reachSignature } from './guarantor-support';
import {
  CONTRACT,
  FOLIO,
  NOTE,
  openSignatures,
  prepare,
  signatures,
  signatureUrl,
  signLink,
} from './signing-support';
import { expectAccessible, expectNoHorizontalScroll, fillSigners, press, readDocuments } from './support';

/**
 * One document per type, the date of each signature and agreements that end. They run from signing.spec.ts, which
 * holds the only fake DIGID: its port is one.
 */
export function documentCases(): void {
  test('two people sign the contract and the promissory note with DIGID, one after the other', async ({
    page,
  }) => {
    await openSignatures(page);
    await page.getByRole('button', { name: 'Preparar firma con DIGID' }).click();
    await expect(page.getByText('Escribe un correo válido.').first()).toBeVisible();
    await prepare(page);
    expect(digid.documents.map(({ name }) => name)).toEqual([
      `YUNTOX-PRUEBA-${FOLIO}-contrato`,
      `YUNTOX-PRUEBA-${FOLIO}-pagaré`,
    ]);
    // Each person is registered once for both documents.
    expect(digid.names).toHaveLength(2);

    // Read before signing: the buttons stay off until the end of each document.
    await expect(page.getByRole('button', { name: /^Firmar documento/ })).toHaveCount(2);
    for (const button of await page.getByRole('button', { name: /^Firmar documento/ }).all())
      await expect(button).toBeDisabled();
    await readDocuments(page);
    await expect(signLink(page, CONTRACT, 'Persona A')).toHaveAttribute('href', signatureUrl(7, 1));
    await expect(signLink(page, NOTE, 'Persona A')).toHaveAttribute('href', signatureUrl(8, 1));
    // Its own links are here; only the others can be emailed, about both documents.
    await expect(signLink(page, CONTRACT, 'Persona B')).toHaveCount(0);
    await press(page, 'Enviar por correo');
    await expect(page.getByText('DIGID aceptó la solicitud de correo para Persona B.')).toBeVisible();
    expect(digid.invitations).toEqual(
      expect.arrayContaining(
        [7, 8].map((IdDocument) => expect.objectContaining({ IdDocument, IdSign: 2, email: true })),
      ),
    );
    expect(digid.invitations).toHaveLength(2);
    await expectAccessible(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await expectNoHorizontalScroll(page);

    // Signing the first one does not count yet, says which one is left and takes the focus to it.
    await signLink(page, CONTRACT, 'Persona A').focus();
    digid.signedOf = { 7: 1 };
    await expect(page.getByText(`Falta: ${NOTE}`)).toBeVisible({ timeout: 8_000 });
    await expect(signLink(page, NOTE, 'Persona A')).toBeFocused();
    await expect(signLink(page, CONTRACT)).toHaveCount(0);
    await expect(page.getByText(`Falta: ${NOTE}`)).toBeVisible();
    await expect(signatures(page, 'Pendiente')).toHaveCount(2);

    await page.reload();
    await expect(signLink(page, NOTE)).toBeVisible();
    digid.signedOf = {};
    digid.signedCount = digid.names.length;
    await expect(page.getByText('Todas las personas firmaron.')).toBeVisible({ timeout: 8_000 });
    for (const name of ['contrato', 'pagaré']) {
      const download = page.waitForEvent('download');
      await press(page, `Descargar ${name} firmado`);
      expect((await download).suggestedFilename()).toBe(`YUNTOX-${FOLIO}-${name}-firmado.zip`);
    }
    await press(page, 'Completar formalización');
    await expect(page.getByRole('button', { name: 'Registrar que confirmó haberlo recibido' })).toBeVisible();
  });

  test('three people count as signed once each of them signed both documents', async ({ page }) => {
    await reachSignature(page, [NOTE]);
    await prepare(page);
    expect(digid.documents).toHaveLength(2);
    digid.signedOf = { 7: 3 };
    await expect(page.getByText('Firmado por todas las personas.')).toHaveCount(1, { timeout: 8_000 });
    await expect(signatures(page, 'Pendiente')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Completar formalización' })).toHaveCount(0);
    digid.signedOf = { 7: 3, 8: 3 };
    await expect(signatures(page, 'Firmado')).toHaveCount(3, { timeout: 8_000 });
    await expect(page.getByRole('button', { name: 'Completar formalización' })).toBeEnabled();
  });

  test('when the second document cannot be created, the first one is cancelled', async ({ page }) => {
    await openSignatures(page);
    await fillSigners(page);
    digid.failingCreation = 2;
    await press(page, 'Preparar firma con DIGID');
    await expect(
      page.getByText('El servicio de DIGID no está disponible. Inténtalo de nuevo en unos minutos.'),
    ).toBeVisible();
    expect(digid.cancellations).toEqual([7]);
    await expect(page.getByLabel('Correo').first()).toHaveValue('persona0@example.com');
  });

  test('one cancelled document ends the process and the other one is cancelled too', async ({ page }) => {
    await openSignatures(page);
    await prepare(page);
    digid.signedOf = { 7: 1 };
    Object.assign(digid.documents[1] ?? {}, { isCancelled: true });
    await expect(page.getByText('La firma se canceló y sus enlaces ya no funcionan.')).toBeVisible({
      timeout: 8_000,
    });
    await expect.poll(() => digid.cancellations).toEqual([7]);
  });

  test('the list shows the date DIGID gives, read as Mexico City time', async ({ page }) => {
    await openSignatures(page);
    await prepare(page);
    // Today in Mexico City, late at night: in UTC it is already the next day.
    const today = new Date(Date.now() - 6 * 3_600_000).toISOString().slice(0, 10);
    const tomorrow = new Date(Date.parse(`${today}T07:00:00Z`) + 24 * 3_600_000);
    await page.clock.setFixedTime(tomorrow);
    for (const person of [1, 2]) {
      digid.dates[`7-${person}`] = `${today} 23:40:00`;
      // The last document signed gives the date of the person.
      digid.dates[`8-${person}`] = `${today} 23:55:00`;
    }
    digid.signedCount = digid.names.length;
    const shown = new RegExp(`^${Number(today.slice(8))} \\p{L}+, 23:55 hrs$`, 'u');
    await expect(page.getByRole('main').getByRole('listitem').getByText(shown)).toHaveCount(2, {
      timeout: 8_000,
    });
  });
}
