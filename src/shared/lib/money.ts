/** Money is always an integer number of MXN cents. */
const AMOUNT_PATTERN = /^\d{1,9}(\.\d{0,2})?$/;

const moneyFormatter = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export const formatMoney = (cents: number): string => moneyFormatter.format(cents / 100);

/** Parses user input without going through floating point. Returns null when it is not an amount. */
export function parseMoney(text: string): number | null {
  const normalized = text.trim().replaceAll(',', '');
  if (!AMOUNT_PATTERN.test(normalized)) return null;
  const [whole = '0', fraction = ''] = normalized.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Value for an editable amount field: "10000" or "958.33". */
export function toAmountInput(cents: number): string {
  const fraction = cents % 100;
  const whole = String(Math.trunc(cents / 100));
  return fraction === 0 ? whole : `${whole}.${String(fraction).padStart(2, '0')}`;
}
