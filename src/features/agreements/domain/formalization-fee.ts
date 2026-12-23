export interface FormalizationFee {
  readonly documentCents: number;
  readonly signatureCents: number;
  readonly vatCents: number;
  readonly totalCents: number;
}

const DOCUMENT_CENTS = 9_900;

/**
 * Price list from the architecture document, section 9 (Dec 1, 2026). It replaces the "$99 + 1%" formula.
 * Values are literal: recomputing the VAT of the last tier gives one cent less than the published amount.
 */
const FEE_TIERS = [
  { upToCents: 500_000, signatureCents: 5_000, vatCents: 2_384, totalCents: 17_284 },
  { upToCents: 1_000_000, signatureCents: 7_255, vatCents: 2_745, totalCents: 19_900 },
  { upToCents: 2_500_000, signatureCents: 20_186, vatCents: 4_814, totalCents: 34_900 },
  { upToCents: 5_000_000, signatureCents: 41_738, vatCents: 8_262, totalCents: 59_900 },
  { upToCents: 10_000_000, signatureCents: 76_221, vatCents: 13_779, totalCents: 99_900 },
  { upToCents: 15_000_000, signatureCents: 119_324, vatCents: 20_676, totalCents: 149_900 },
  { upToCents: 20_000_000, signatureCents: 162_428, vatCents: 27_572, totalCents: 199_900 },
  { upToCents: Number.POSITIVE_INFINITY, signatureCents: 248_634, vatCents: 41_366, totalCents: 299_900 },
] as const;

export function formalizationFee(principalCents: number): FormalizationFee {
  const tier = FEE_TIERS.find(({ upToCents }) => principalCents <= upToCents) ?? FEE_TIERS[7];
  return {
    documentCents: DOCUMENT_CENTS,
    signatureCents: tier.signatureCents,
    vatCents: tier.vatCents,
    totalCents: tier.totalCents,
  };
}
