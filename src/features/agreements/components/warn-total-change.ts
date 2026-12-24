import { notify } from '@/shared/ui/notify';
import type { LoanQuote } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';

/** The browser calculates what people see, but the API decides what is saved. */
export function warnTotalChange(shown: LoanQuote, saved: LoanQuote): void {
  if (shown.totalCents === saved.totalCents) return;
  notify(
    'warning',
    `El acuerdo se guardó con un total de ${formatMoney(saved.totalCents)}, distinto de los ${formatMoney(shown.totalCents)} que calculaste. Revisa las condiciones antes de continuar.`,
    { duration: Infinity },
  );
}
