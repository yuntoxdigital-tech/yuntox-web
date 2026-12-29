import { describe, expect, it } from 'vitest';
import { calculatorExample } from './calculator-examples';

describe('examples of the calculator cards', () => {
  it('shows what the engine calculates, to whoever lends', () => {
    expect(calculatorExample('popular', 'lender')).toBe(
      'Prestas $10,000 en 12 pagos y quieres ganar $1,500 → tu conocido paga $11,500.00 en total, unos $958.33 por pago.',
    );
    expect(calculatorExample('financial', 'lender')).toBe(
      '$10,000 en 12 pagos con 1.33% mensual de interés simple → cuota $966.33 · interés total $1,596.00.',
    );
  });

  it('speaks to whoever borrows', () => {
    expect(calculatorExample('popular', 'borrower')).toBe(
      'Pides $10,000 en 12 pagos y aceptas $1,500 de interés → pagas $11,500.00 en total, unos $958.33 por pago.',
    );
  });
});
