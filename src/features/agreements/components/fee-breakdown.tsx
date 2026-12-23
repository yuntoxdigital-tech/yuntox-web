import { formatMoney } from '@/shared/lib/money';
import { KeyValues } from '@/shared/ui/key-values';
import { formalizationFee } from '../domain/formalization-fee';

interface FeeBreakdownProps {
  principalCents: number;
  isReinforcedLevel: boolean;
}

export function FeeBreakdown({ principalCents, isReinforcedLevel }: FeeBreakdownProps) {
  if (!isReinforcedLevel) return <KeyValues items={[['Nivel básico', 'Sin costo']]} />;
  const { documentCents, signatureCents, vatCents, totalCents } = formalizationFee(principalCents);
  return (
    <KeyValues
      items={[
        ['Generación del documento', formatMoney(documentCents)],
        ['Firma y conservación', formatMoney(signatureCents)],
        ['IVA', formatMoney(vatCents)],
        ['Total estimado', `${formatMoney(totalCents)} MXN`],
      ]}
    />
  );
}
