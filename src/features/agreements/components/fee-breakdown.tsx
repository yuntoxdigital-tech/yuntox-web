import { formatMoney } from '@/shared/lib/money';
import { KeyValues } from '@/shared/ui/key-values';
import { formalizationFee } from '../domain/formalization-fee';
import { isReinforced, type SafeguardId } from '../domain/safeguards';

interface FeeBreakdownProps {
  principalCents: number;
  safeguards: readonly SafeguardId[];
}

export function FeeBreakdown({ principalCents, safeguards }: FeeBreakdownProps) {
  if (!isReinforced(safeguards)) return <KeyValues items={[['Nivel básico', 'Sin costo']]} />;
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
