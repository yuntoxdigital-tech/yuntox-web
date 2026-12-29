import { expect, test, type Locator } from '@playwright/test';
import { AVAL, fillSupport, startRequest } from './steps-support';
import { calculate, expectAccessible, expectNoHorizontalScroll, follow, press, signIn } from './support';

/** Pixels of the typed value that do not fit inside the field. */
const hiddenText = (field: Locator) =>
  field.evaluate((input: HTMLInputElement) => {
    const style = getComputedStyle(input);
    const context = document.createElement('canvas').getContext('2d');
    if (context) context.font = `${style.fontSize} ${style.fontFamily}`;
    const taken = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'] as const;
    const room = taken.reduce((width, side) => width - parseFloat(style[side]), input.offsetWidth);
    return Math.max(0, Math.ceil((context?.measureText(input.value).width ?? 0) - room));
  });

for (const { width, rootSize } of [
  { width: 360, rootSize: '100%' },
  { width: 768, rootSize: '100%' },
  { width: 1024, rootSize: '100%' },
  { width: 1440, rootSize: '100%' },
  { width: 360, rootSize: '200%' },
  { width: 1440, rootSize: '200%' },
]) {
  test(`the three steps and the correction are accessible at ${width}px, text ${rootSize}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const check = async () => {
      await page.addStyleTag({ content: `html { font-size: ${rootSize} }` });
      await expectNoHorizontalScroll(page);
      // From the top, so what stays on screen does not overlap a control halfway through the page.
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectAccessible(page);
    };
    await signIn(page);
    await startRequest(page);
    await page.getByLabel(AVAL).check();
    await page.getByLabel('Garantía prendaria').check();
    await fillSupport(page);
    await check();
    for (const label of ['WhatsApp del aval (10 dígitos)', 'Valor aproximado del bien'])
      expect(await hiddenText(page.getByLabel(label)), label).toBe(0);
    // Going back with the keyboard, the meter that stays on top never covers the whole focused control.
    await page.getByRole('button', { name: 'Continuar al paso 3' }).focus();
    for (let step = 0; step < 14; step += 1) {
      await page.keyboard.press('Shift+Tab');
      const covered = await page.evaluate(() => {
        const meter = document.querySelector('[role="meter"]')?.closest('.sticky')?.getBoundingClientRect();
        const focused = document.activeElement?.getBoundingClientRect();
        return Boolean(meter && focused && focused.top >= meter.top && focused.bottom <= meter.bottom);
      });
      expect(covered, `control ${step} behind the meter`).toBe(false);
    }
    await press(page, 'Continuar al paso 3');
    await expect(page.getByRole('heading', { name: 'Revisa tu solicitud' })).toBeVisible();
    await check();

    await press(page, 'Compartir solicitud');
    await press(page, 'Marcar como enviada');
    await expect(page.getByText('Enviado, espera aceptación')).toBeVisible();
    await follow(page, 'Modificar acuerdo');
    await page.getByLabel('Monto del préstamo', { exact: true }).fill('300000');
    await page.getByLabel('Interés total en pesos').fill('99999');
    await calculate(page);
    await check();
    for (const label of ['Monto del préstamo', 'Interés total en pesos', '¿Cuántos pagos?'])
      expect(await hiddenText(page.getByLabel(label, { exact: true })), label).toBe(0);
    await press(page, 'Continuar al paso 2');
    await check();
    await press(page, 'Continuar al paso 3');
    await check();
    await press(page, 'Guardar y reenviar');
    await check();
  });
}
