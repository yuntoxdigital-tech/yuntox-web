import { formatMoney } from '@/shared/lib/money';
import { KeyValues } from '@/shared/ui/key-values';
import type { FormalizationFee } from '../domain/formalization-fee';

interface FeeRowsProps {
  fee: FormalizationFee;
  totalLabel?: string;
}

export const FeeRows = ({ fee, totalLabel = 'Total' }: FeeRowsProps) => (
  <KeyValues
    items={[
      ['Generación del documento', formatMoney(fee.documentCents)],
      ['Firma y conservación', formatMoney(fee.signatureCents)],
      ['IVA', formatMoney(fee.vatCents)],
      [totalLabel, `${formatMoney(fee.totalCents)} MXN`],
    ]}
  />
);
