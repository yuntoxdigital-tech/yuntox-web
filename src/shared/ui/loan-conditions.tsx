import { describeConditions, type LoanQuote } from '@/shared/domain/loan';
import { KeyValues } from './key-values';

export const LoanConditions = ({ quote }: { quote: LoanQuote }) => (
  <KeyValues items={describeConditions(quote)} />
);
