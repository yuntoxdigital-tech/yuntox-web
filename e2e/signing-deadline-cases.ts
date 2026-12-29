import { expect, test, type Page } from '@playwright/test';
import { digid } from './fake-digid';
import { reachSignature } from './guarantor-support';
import { CONTRACT, FOLIO, NOTE, openSignatures, prepare, signatures, signLink } from './signing-support';
import { press, readDocuments } from './support';
import { openAs, OTHER, OWNER, THIRD } from './two-accounts';

const DAY = 86_400_000;
const CLOSED = 'Cancelado sin completar la formalización';

interface Saved {
  folio: string;
  status: string;
  events: { type: string; at: string }[];
}

const saved = (page: Page, folio = FOLIO) =>
  page.evaluate((wanted) => {
    const all = JSON.parse(localStorage.getItem('yuntox.agreements.v5.5500000000') ?? '[]') as Saved[];
    return all.find((one) => one.folio === wanted);
  }, folio);
const status = async (page: Page, folio = FOLIO) => (await saved(page, folio))?.status;
const cancelled = () => [...digid.cancellations].sort();

/** A moment of Mexico City, that many days after the agreement was accepted. */
async function dayOfTerm(page: Page, days: number, time = '12:00:00', folio = FOLIO): Promise<string> {
  const accepted = (await saved(page, folio))?.events.findLast(({ type }) => type === 'accept');
  const at = Date.parse(accepted?.at ?? '') - 6 * 3_600_000 + days * DAY;
  return `${new Date(at).toISOString().slice(0, 10)}T${time}-06:00`;
}

/** The open screen looks at the day when it is shown again. */
async function goTo(page: Page, instant: string): Promise<void> {
  await page.clock.setFixedTime(new Date(instant));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
}

const daysLater = async (page: Page, days: number) => goTo(page, await dayOfTerm(page, days));

/** The preparation is recorded in the agreement before the clock moves. */
async function recorded(page: Page): Promise<void> {
  const stored = () => page.evaluate(() => JSON.stringify({ ...localStorage }));
  await expect.poll(stored).toContain('prepareDocuments');
}

async function prepareAndRecord(page: Page): Promise<void> {
  await openSignatures(page);
  await prepare(page);
  await recorded(page);
}

/** Every person signs every document, on the date given to DIGID. */
function signAll(date?: string): void {
  if (date)
    for (const key of ['7-1', '7-2', '8-1', '8-2']) digid.dates[key] = date.slice(0, 19).replace('T', ' ');
  digid.signedCount = digid.names.length;
}

const complete = (page: Page) => page.getByRole('button', { name: 'Completar formalización' });

/** Days 14, 15 and 16 from the acceptance, and what happens after the last one. */
export function deadlineCases(): void {
  test('signing shows "Firmas pendientes" with who is missing, and day 16 cancels', async ({ page }) => {
    await prepareAndRecord(page);
    digid.signedOf = { 7: 1 };
    await expect(page.getByText(`Falta: ${NOTE}`)).toBeVisible({ timeout: 8_000 });
    for (const path of ['/agreements', `/agreements/${FOLIO}`]) {
      await page.goto(path);
      await expect(page.getByText(/^Firmas pendientes · Faltan: tú y /).first()).toBeVisible();
    }
    await page.goto(`/agreements/${FOLIO}/formalize`);
    await daysLater(page, 16);
    // The screen of the automatic cancellation, which says nothing about the payment.
    await expect(page).toHaveURL(new RegExp(`/agreements/${FOLIO}/result$`), { timeout: 8_000 });
    await expect(page.getByText('15 días sin completar la formalización')).toBeVisible();
    await expect(page.getByRole('main').getByText(/pago/i)).toHaveCount(0);
    await expect.poll(cancelled).toEqual([7, 8]);
  });

  test('on days 14 and 15 it can still be signed', async ({ page }) => {
    await prepareAndRecord(page);
    for (const day of [14, 15]) {
      await daysLater(page, day);
      await page.reload();
      await readDocuments(page);
      await expect(signLink(page, CONTRACT)).toBeVisible();
    }
    expect(await status(page)).toBe('accepted');
    expect(digid.cancellations).toEqual([]);
  });

  test('preparing late, or again, does not restart the fifteen days', async ({ page }) => {
    await openSignatures(page);
    await daysLater(page, 14);
    await prepare(page);
    await recorded(page);
    Object.assign(digid.documents[0] ?? {}, { isCancelled: true });
    await page.reload();
    await press(page, 'Preparar la firma de nuevo');
    digid.names = [];
    await prepare(page);
    await daysLater(page, 15);
    expect(await status(page)).toBe('accepted');
    await daysLater(page, 16);
    await expect.poll(() => status(page), { timeout: 10_000 }).toBe('cancelled');
    await expect.poll(cancelled).toEqual([10, 8, 9].sort());
  });

  test.describe('in another time zone', () => {
    test.use({ timezoneId: 'Asia/Tokyo' });

    test('the last day ends at midnight of Mexico City, with the screen open', async ({ page }) => {
      await prepareAndRecord(page);
      await page.clock.setFixedTime(new Date(await dayOfTerm(page, 15, '23:59:00')));
      await page.waitForTimeout(6_000);
      expect(await status(page)).toBe('accepted');
      await page.clock.setFixedTime(new Date(await dayOfTerm(page, 16, '00:01:00')));
      await expect.poll(() => status(page), { timeout: 15_000 }).toBe('cancelled');
    });
  });

  test('a signature dated 23:59 of the last day counts', async ({ page }) => {
    await prepareAndRecord(page);
    signAll(await dayOfTerm(page, 15, '23:59:00'));
    await goTo(page, await dayOfTerm(page, 16, '00:01:00'));
    await page.reload();
    await expect(complete(page)).toBeEnabled({ timeout: 8_000 });
    expect(await status(page)).toBe('accepted');
  });

  test('a signature dated after midnight of the last day does not count', async ({ page }) => {
    await prepareAndRecord(page);
    signAll(await dayOfTerm(page, 16, '00:00:30'));
    await goTo(page, await dayOfTerm(page, 16, '00:01:00'));
    await page.reload();
    await expect.poll(() => status(page), { timeout: 10_000 }).toBe('cancelled');
  });

  test('signatures made in time count even if the web learns about them later', async ({ page }) => {
    await prepareAndRecord(page);
    await page.goto('/agreements');
    signAll();
    await daysLater(page, 20);
    await page.goto(`/agreements/${FOLIO}/formalize`);
    await expect(signatures(page, 'Firmado')).toHaveCount(2, { timeout: 8_000 });
    await expect(complete(page)).toBeEnabled();
    expect(digid.cancellations).toEqual([]);
  });

  test('a completed signing never ends', async ({ page }) => {
    await prepareAndRecord(page);
    signAll();
    await expect(complete(page)).toBeEnabled({ timeout: 8_000 });
    await daysLater(page, 40);
    await page.reload();
    await press(page, 'Completar formalización');
    await expect.poll(() => status(page)).toBe('formalized');
    expect(digid.cancellations).toEqual([]);
  });

  test('an answer from before the deadline does not end the process once the day changes', async ({
    page,
  }) => {
    await prepareAndRecord(page);
    await daysLater(page, 15);
    await expect(page.getByRole('button', { name: /^Firmar documento/ }).first()).toBeVisible();
    // The screen keeps the last answer while the next one does not arrive.
    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/signing/**', async (route) => {
      await held;
      await route.continue();
    });
    signAll();
    await daysLater(page, 16);
    // Long enough for a closing, which would leave this screen.
    await page.waitForTimeout(2_000);
    await expect(page).toHaveURL(new RegExp(`/agreements/${FOLIO}/formalize$`));
    release();
    await expect(signatures(page, 'Firmado')).toHaveCount(2, { timeout: 8_000 });
    await expect(complete(page)).toBeEnabled();
    expect(digid.cancellations).toEqual([]);
  });

  test('while DIGID cannot be asked nothing is cancelled, and closing is tried again', async ({ page }) => {
    await prepareAndRecord(page);
    await page.goto('/agreements');
    await daysLater(page, 16);
    digid.isDown = true;
    await page.goto(`/agreements/${FOLIO}`);
    const history = page.getByText(CLOSED);
    await expect(page.getByRole('heading', { level: 1, name: 'Detalle del acuerdo' })).toBeVisible();
    await expect(history).toHaveCount(0);

    // DIGID answers, but not to cancel: the agreement closes and the documents wait.
    digid.isDown = false;
    digid.isCancelDown = true;
    await page.reload();
    await expect(history.first()).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(digid.cancellations).toEqual([]);

    digid.isCancelDown = false;
    await page.reload();
    await expect.poll(cancelled).toEqual([7, 8]);
  });

  test('a document DIGID no longer has is told, and after the deadline it cancels', async ({ page }) => {
    await prepareAndRecord(page);
    digid.documents = digid.documents.filter(({ id }) => id !== 7);
    await page.reload();
    await expect(page.getByText('El documento ya no está disponible.')).toBeVisible();
    await expect.poll(cancelled).toEqual([8]);
    await daysLater(page, 16);
    // With no documents left it closes by its dates, which nothing has to record.
    await page.goto(`/agreements/${FOLIO}`);
    await expect(page.getByRole('heading', { name: new RegExp(`^${CLOSED}`) })).toBeVisible();
  });

  test('a document DIGID lost does not keep the agreement open past the deadline', async ({ page }) => {
    await prepareAndRecord(page);
    await page.goto('/agreements');
    digid.documents = [];
    await daysLater(page, 16);
    await page.goto(`/agreements/${FOLIO}`);
    await expect.poll(() => status(page), { timeout: 10_000 }).toBe('cancelled');
  });

  test('paid and never prepared: everybody reads that it ran out of time, and DIGID is not asked', async ({
    page,
  }) => {
    const folio = await reachSignature(page);
    await page.clock.setFixedTime(new Date(await dayOfTerm(page, 16, '12:00:00', folio)));
    await openAs(page, OWNER, '/agreements');
    await expect(page.getByText(new RegExp(`^${CLOSED}`))).toBeVisible();
    for (const who of [OWNER, OTHER, THIRD]) {
      await openAs(page, who, '/notifications');
      const title = who === THIRD ? 'Acuerdo cancelado' : 'Solicitud cancelada';
      await expect(page.getByRole('main').getByText(title).first()).toBeVisible();
    }
    await openAs(page, OWNER, `/agreements/${folio}/formalize`);
    await expect(page.getByRole('button', { name: 'Preparar firma con DIGID' })).toHaveCount(0);
    expect(digid.calls).toEqual([]);
  });

  test('with a guarantor: who backs it leaves the closing to the parties, and is told', async ({ page }) => {
    const folio = await reachSignature(page);
    await prepare(page);
    await recorded(page);
    await page.clock.setFixedTime(new Date(await dayOfTerm(page, 16, '12:00:00', folio)));
    await openAs(page, THIRD, `/agreements/${folio}/formalize`);
    await readDocuments(page);
    await expect(page.getByRole('link', { name: /Firmar documento/ })).toHaveCount(0);
    expect(await status(page, folio)).toBe('accepted');
    await openAs(page, OWNER, `/agreements/${folio}/formalize`);
    await expect.poll(() => status(page, folio), { timeout: 10_000 }).toBe('cancelled');
    await expect.poll(cancelled).toEqual([7]);
    await openAs(page, THIRD, '/notifications');
    await expect(page.getByRole('main').getByText('Acuerdo cancelado').first()).toBeVisible();
  });
}
