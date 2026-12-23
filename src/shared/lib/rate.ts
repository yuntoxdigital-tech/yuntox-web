/** Rates are basis points: 100 = 1%. Two-decimal percentages share the amount parser. */
import { parseMoney, toAmountInput } from './money';

export const parseRate = parseMoney;
export const toRateInput = toAmountInput;
export const formatRate = (basisPoints: number): string => `${(basisPoints / 100).toFixed(2)}%`;
