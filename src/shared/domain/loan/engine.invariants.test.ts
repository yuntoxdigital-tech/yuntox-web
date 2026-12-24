import { expect, it } from 'vitest';
import { suggestFirstPayment } from './calendar';
import { calculateQuote } from './engine';
import { PAYMENT_FREQUENCIES, type Installment, type LoanInterest, type LoanTerms } from './types';

const SAMPLES = 20_000;
let seed = 7;
/** Repeatable, so a failure can be reproduced. */
const random = (): number => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
const between = (min: number, max: number): number => min + Math.floor(random() * (max - min + 1));
const pick = <Item>(items: readonly Item[]): Item => items[between(0, items.length - 1)] as Item;

const randomInterest = (): LoanInterest =>
  pick<() => LoanInterest>([
    () => ({ method: 'fixed', amountCents: between(0, 9_999_999) }),
    () => ({ method: 'simple', monthlyRateBps: between(0, 3_600) }),
    () => ({ method: 'compound', monthlyRateBps: between(0, 3_600) }),
  ])();

const randomTerms = (): LoanTerms => ({
  name: '',
  principalCents: between(20_000, 30_000_000),
  interest: randomInterest(),
  lateFee: { kind: 'daily', amountCents: 0 },
  frequency: pick(PAYMENT_FREQUENCIES),
  customDays: between(1, 365),
  installmentCount: pick([1, 2, 12, 60, between(1, 999)]),
  startDate: '2026-01-31',
  firstPaymentDate: pick(['2026-02-01', '2026-02-28', '2026-03-01', '2029-07-15']),
});

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

const isSound = ({ paymentCents, balanceCents, split }: Installment): boolean =>
  Number.isInteger(paymentCents) &&
  paymentCents > 0 &&
  balanceCents >= 0 &&
  (split === null || split.interestCents + split.principalCents === paymentCents);

it('never loses a cent, whatever the terms', () => {
  let accepted = 0;
  for (let sample = 0; sample < SAMPLES; sample += 1) {
    const terms = randomTerms();
    const result = calculateQuote(terms);
    if (!result.ok) continue;
    accepted += 1;
    const { installments, totalCents, interestCents } = result.value;
    const dates = installments.map(({ date }) => date);
    const repaid = sum(installments.map(({ split }) => split?.principalCents ?? 0));
    const checks = {
      total: sum(installments.map(({ paymentCents }) => paymentCents)) === totalCents,
      interest: totalCents - interestCents === terms.principalCents,
      principal: terms.interest.method === 'fixed' || repaid === terms.principalCents,
      settled: installments.at(-1)?.balanceCents === 0,
      installments: installments.every(isSound),
      dates: dates.every((date, index) => index === 0 || date > (dates[index - 1] ?? '')),
    };
    if (Object.values(checks).includes(false)) expect({ terms, checks }).toBeNull();
  }
  expect(accepted).toBeGreaterThan(SAMPLES / 4);
});

it('charges every payment alike when the first date is the regular one', () => {
  for (let sample = 0; sample < SAMPLES; sample += 1) {
    const terms = { ...randomTerms(), installmentCount: 3 };
    const firstPaymentDate = suggestFirstPayment(terms.startDate, terms.frequency, terms.customDays);
    const result = calculateQuote({ ...terms, firstPaymentDate });
    if (!result.ok) continue;
    const { installments, regularPaymentCents } = result.value;
    if (installments[0]?.paymentCents !== regularPaymentCents) expect({ terms, firstPaymentDate }).toBeNull();
  }
});
