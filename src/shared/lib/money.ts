/** Money is always an integer number of MXN cents. */
/** Commas only separate thousands, so "2,5" is an error instead of 25. */
const AMOUNT_PATTERN = /^(\d{1,9}|\d{1,3}(,\d{3}){1,2})(\.\d{0,2})?$/;

const moneyFormatter = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

const shortFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  trailingZeroDisplay: 'stripIfInteger',
});

export const formatMoney = (cents: number): string => moneyFormatter.format(cents / 100);

/** Without ".00", for limits inside a sentence. */
export const formatShortMoney = (cents: number): string => shortFormatter.format(cents / 100);

/** Parses user input without going through floating point. Returns null when it is not an amount. */
export function parseMoney(text: string): number | null {
  const amount = text.trim();
  if (!AMOUNT_PATTERN.test(amount)) return null;
  const [whole = '0', fraction = ''] = amount.replaceAll(',', '').split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Value for an editable amount field: "10000" or "958.33". */
export function toAmountInput(cents: number): string {
  const fraction = cents % 100;
  const whole = String(Math.trunc(cents / 100));
  return fraction === 0 ? whole : `${whole}.${String(fraction).padStart(2, '0')}`;
}
