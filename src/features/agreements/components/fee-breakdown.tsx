import { KeyValues } from '@/shared/ui/key-values';
import { formalizationFee } from '../domain/formalization-fee';
import { isReinforced, type SafeguardId } from '../domain/safeguards';
import { FeeRows } from './fee-rows';

interface FeeBreakdownProps {
  principalCents: number;
  safeguards: readonly SafeguardId[];
  /** Once accepted the amount no longer changes. */
  isFinal?: boolean;
}

export function FeeBreakdown({ principalCents, safeguards, isFinal }: FeeBreakdownProps) {
  if (!isReinforced(safeguards)) return <KeyValues items={[['Nivel básico', 'Sin costo']]} />;
  return <FeeRows fee={formalizationFee(principalCents)} totalLabel={isFinal ? 'Total' : 'Total estimado'} />;
}
