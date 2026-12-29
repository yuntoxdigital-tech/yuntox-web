import { expect, test, type Page } from '@playwright/test';
import { openSecondTab, stored } from './steps-support';
import { calculate, createDraft, fillLoan, press, seedExamples, share, signIn } from './support';

const KEY = 'yuntox.agreements.v5.5500000000';
const main = (page: Page) => page.getByRole('main');
const amount = (page: Page) => page.getByLabel('Monto del préstamo', { exact: true });
const firstPayment = (page: Page) => page.getByLabel('Fecha del primer pago');
const PAST = 'La fecha del primer pago ya pasó';

/** Rewrites the only saved agreement, for what would take months or another account. */
async function rewrite(page: Page, changes: Record<string, unknown>, dates?: [string, string]) {
  await page.evaluate(
    ([key, extra, past]) => {
      const [first] = JSON.parse(localStorage.getItem(key) ?? '[]') as [
        { quote: { terms: Record<string, unknown> } },
      ];
      if (past) Object.assign(first.quote.terms, { startDate: past[0], firstPaymentDate: past[1] });
      localStorage.setItem(key, JSON.stringify([{ ...first, ...extra }]));
    },
    [KEY, changes, dates] as const,
  );
  await page.reload();
}

const OLD: [string, string] = ['2020-01-01', '2020-02-01'];

async function shared(page: Page): Promise<string> {
  await signIn(page);
  await createDraft(page);
  await share(page);
  return String((await stored(page))[0]?.folio);
}

/** Words cut in two, amounts broken and texts ending in an ellipsis. */
const broken = (page: Page, selector: string) =>
  page.evaluate(async (query) => {
    await document.fonts.ready;
    for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
    const wordsOf = (element: Element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const nodes: Node[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
      return nodes.flatMap((node) =>
        [...(node.textContent ?? '').matchAll(/[^\s]+/g)].map((word) => ({ node, word })),
      );
    };
    const isCut = ({ node, word }: ReturnType<typeof wordsOf>[number]) => {
      const range = document.createRange();
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const rects = [...range.getClientRects()];
      const lines = new Set(rects.map(({ top }) => Math.round(top)));
      return lines.size > 1 || rects.some(({ right }) => right > window.innerWidth + 1);
    };
    const cut: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>(query)) {
      if (getComputedStyle(element).textOverflow === 'ellipsis' && element.scrollWidth > element.clientWidth)
        cut.push(`ellipsis: ${element.textContent}`);
      cut.push(
        ...wordsOf(element)
          .filter(isCut)
          .map(({ word }) => word[0]),
      );
    }
    return cut;
  }, selector);

const enlarge = (page: Page) => page.addStyleTag({ content: 'html { font-size: 200% }' });

test('the simulator opens with the storage blocked', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, {
        get: () => {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
  });
  await page.goto('/simulator');
  await expect(amount(page)).toBeVisible();
});

test('names in the list wrap instead of being cut', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements');
  await seedExamples(page);
  for (const [width, isLarge] of [
    [360, false],
    [768, false],
    [1024, false],
    [360, true],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/agreements');
    await expect(main(page).getByRole('listitem').first()).toBeVisible();
    if (isLarge) await enlarge(page);
    const cut = await broken(page, 'main li a span');
    expect(
      cut.filter((text) => text.startsWith('ellipsis')),
      `${width}`,
    ).toEqual([]);
  }
});

test('the notice of a newer version comes into view with the focus', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await signIn(page);
  await createDraft(page);
  const folio = String((await stored(page))[0]?.folio);
  await page.goto(`/agreements/${folio}/edit`);
  await calculate(page);
  const other = await openSecondTab(page, page.url());
  await amount(other).fill('99000');
  await calculate(other);
  await press(other, 'Guardar cambios');
  await press(page, 'Guardar cambios');
  const notice = page.getByRole('group', { name: 'Aviso de cambios' });
  await expect(notice).toBeFocused();
  await expect(notice).toBeInViewport({ ratio: 1 });
});

for (const [screen, path, heading] of [
  ['detail', '', /Venció sin respuesta/],
  ['list', 'list', /Venció sin respuesta/],
  ['counterparty', '/counterparty', 'Este paso ya no está disponible'],
  ['editor', '/edit', 'Este paso ya no está disponible'],
] as const) {
  test(`a ${screen} left open sees the proposal expire`, async ({ page }) => {
    await page.clock.install();
    const folio = await shared(page);
    await page.goto(path === 'list' ? '/agreements' : `/agreements/${folio}${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.clock.fastForward(32 * 86_400_000);
    await expect(main(page).getByText(heading).first()).toBeVisible();
  });
}

test('reusing the data proposes new dates and says so', async ({ page }) => {
  const folio = await shared(page);
  await rewrite(page, { status: 'declined' }, OLD);
  await page.goto(`/agreements/${folio}/result`);
  await press(page, 'Usar los datos anteriores');
  await expect(main(page)).toContainText('propusimos fechas nuevas desde hoy');
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
  await expect(page.getByLabel('Inicio del préstamo')).toHaveValue(today);
  await expect(amount(page)).toHaveValue(/^10000/);
});

test('a schedule that already started is neither shared nor sent again', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await press(page, 'Continuar al paso 3');
  await expect(page.getByRole('heading', { name: 'Vista preliminar de la propuesta' })).toBeVisible();
  await rewrite(page, {}, OLD);
  await press(page, 'Compartir propuesta');
  await expect(page.getByRole('dialog')).toContainText(PAST);
  await expect(page.getByRole('button', { name: 'Marcar como enviada' })).toBeDisabled();

  await page.getByRole('dialog').getByRole('link', { name: 'Modificar acuerdo' }).click();
  await calculate(page);
  await expect(firstPayment(page)).toBeFocused();
  await expect(firstPayment(page)).toHaveAccessibleDescription(new RegExp(PAST));
});

test('only the start of the loan may be in the past', async ({ page }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await fillLoan(page);
  await page.getByLabel('Inicio del préstamo').fill('2020-01-01');
  await firstPayment(page).fill('2099-01-01');
  await calculate(page);
  await expect(page.getByRole('button', { name: 'Continuar al paso 2' })).toBeVisible();
});

test('who accepts late is told to ask for adjustments, and can still accept', async ({ page }) => {
  const folio = await shared(page);
  await rewrite(page, {}, OLD);
  await expect(main(page)).toContainText(PAST);
  await page.goto(`/agreements/${folio}/counterparty`);
  await expect(main(page)).toContainText('Conviene pedir ajustes');
  await expect(page.getByRole('button', { name: 'Aceptar propuesta' })).toBeEnabled();
});

test('a tab opened by another account saves nothing into this one', async ({ page, context }) => {
  await signIn(page);
  await page.goto('/agreements/new');
  await fillLoan(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Persona Privada');
  await calculate(page);
  await context.addCookies([{ name: 'yuntox_demo_account', value: '5511111111', url: page.url() }]);
  await press(page, 'Continuar al paso 2');
  await expect(page.getByText('Tu sesión terminó')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('yuntox.agreements.v5.5511111111'))).toBeNull();
});

test('large amounts and titles are not cut at 360 px with text at 200%', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signIn(page);
  await page.goto('/agreements/new');
  await fillLoan(page, { 'Monto del préstamo': '300000' });
  await calculate(page);
  await page.getByLabel('Nombre del receptor del préstamo').fill('Daniela García');
  await press(page, 'Continuar al paso 2');
  const folio = String((await stored(page))[0]?.folio);
  const paths = [`/agreements/${folio}/protection`, `/agreements/${folio}/edit`, '/agreements/new'];
  await rewrite(page, { status: 'declined' });
  for (const path of [
    ...paths.slice(2),
    `/agreements/${folio}`,
    `/agreements/${folio}/result`,
    '/agreements',
    '/home',
    '/simulator',
    '/documents',
    '/profile',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await enlarge(page);
    expect(await broken(page, 'h1, h2, h3'), path).toEqual([]);
    expect(
      (await broken(page, 'main li a span, main p')).filter((word) => word.includes('$')),
      path,
    ).toEqual([]);
  }
  await page.goto('/agreements');
  await enlarge(page);
  // The example written in the search box fits too.
  const room = await page.getByRole('searchbox').evaluate((input: HTMLInputElement) => {
    const style = getComputedStyle(input);
    const pen = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    pen.font = `${style.fontSize} ${style.fontFamily}`;
    const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    return input.clientWidth - padding - pen.measureText(input.placeholder).width;
  });
  expect(room).toBeGreaterThanOrEqual(0);
});

test('long words in titles fit at 360 px with text at 200%', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const folio = await shared(page);
  await rewrite(page, { status: 'accepted', safeguards: ['officialId', 'promissoryNote'] });
  await page.evaluate((key) => {
    localStorage.setItem(
      key,
      (localStorage.getItem(key) ?? '').replaceAll('Préstamo personal', 'Remodelación'),
    );
  }, KEY);
  for (const leaf of ['', '/formalize']) {
    await page.goto(`/agreements/${folio}${leaf}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await enlarge(page);
    expect(await broken(page, 'h1, h2, h3'), leaf).toEqual([]);
  }
});

test('who asks for the loan reads "solicitud" on the result', async ({ page }) => {
  const folio = await shared(page);
  await rewrite(page, { status: 'declined', role: 'borrower' });
  await page.goto(`/agreements/${folio}/result`);
  await expect(page.getByRole('heading', { name: 'Solicitud no aceptada' })).toBeVisible();
  // The agreed text says "propuesta" also for a request.
  await expect(main(page)).toContainText('declinó la propuesta');
  await expect(page.getByRole('button', { name: 'Crear nueva propuesta' })).toBeVisible();
});

test('a finished agreement has nothing pending', async ({ page }) => {
  await signIn(page);
  await createDraft(page);
  await page.getByLabel('Referencias personales').check();
  await share(page);
  for (const status of ['cancelled', 'settled']) {
    await rewrite(page, { status });
    const card = main(page).getByRole('region', { name: 'Este acuerdo requiere' });
    await expect(card).toContainText('Solicitado');
    await expect(card).not.toContainText(/Pendiente|listos/);
  }
});

test('who was invited does not read their own name as the other side', async ({ page }) => {
  await shared(page);
  await rewrite(page, { isInitiator: false, role: 'borrower', initiatorName: null });
  await expect(main(page)).toContainText('Contraparte: quien inició el acuerdo');
  await rewrite(page, { initiatorName: 'Persona Prestamista' });
  await expect(main(page)).toContainText('Contraparte: Persona Prestamista');
  await page.goto('/agreements?role=borrower');
  await expect(main(page).getByRole('listitem')).toContainText('Persona Prestamista ·');
});

test('the guarantor has no formalization step', async ({ page }) => {
  const folio = await shared(page);
  await rewrite(page, { status: 'formalized', isInitiator: false, role: 'guarantor' });
  await page.goto(`/agreements/${folio}/formalize`);
  await expect(page.getByRole('heading', { name: 'Este paso ya no está disponible' })).toBeVisible();
});

test('the detail does not contradict or repeat itself', async ({ page }) => {
  await shared(page);
  await rewrite(page, { status: 'adjustmentsRequested', adjustmentComment: 'Más plazo' });
  await expect(main(page).getByText(/solicitó ajustes|Ajustes solicitados: te toca/)).toHaveCount(1);
  await expect(main(page)).toContainText('«Más plazo»');
  await rewrite(page, { status: 'active' });
  await expect(main(page)).not.toContainText('Este acuerdo no genera documentos');
});
