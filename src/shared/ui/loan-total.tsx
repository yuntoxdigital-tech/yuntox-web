import { Banknote } from 'lucide-react';
import { describeSchedule, type LoanQuote } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';

/** `interest` shows only what borrowing costs. */
export type TotalView = 'total' | 'toPay' | 'willReceive' | 'willPay' | 'interest';

const HEADINGS: Record<TotalView, string> = {
  total: 'Monto total a liquidar',
  toPay: 'Total a pagar',
  willReceive: 'Terminarías recibiendo',
  willPay: 'Terminarías pagando',
  interest: 'Interés del préstamo',
};

export const LoanTotal = ({ quote, view = 'total' }: { quote: LoanQuote; view?: TotalView }) => (
  <div className="@container rounded-card bg-primary p-[min(1.25rem,5.6vw)] text-white sm:p-6">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold tracking-wide text-violet uppercase">{HEADINGS[view]}</p>
        <p className="mt-1 text-[min(1.875rem,8.4vw)] font-extrabold tracking-tight sm:text-4xl">
          {formatMoney(view === 'interest' ? quote.interestCents : quote.totalCents)}{' '}
          <span className="text-base font-semibold">MXN</span>
        </p>
      </div>
      <Banknote aria-hidden className="size-7 shrink-0 text-violet @max-[16rem]:hidden" />
    </div>
    {view === 'interest' ? null : (
      <p className="mt-2 text-sm leading-relaxed text-violet">
        Capital {formatMoney(quote.terms.principalCents)} + interés {formatMoney(quote.interestCents)}
      </p>
    )}
    <p className="mt-1 text-sm font-semibold">{describeSchedule(quote)}</p>
  </div>
);
