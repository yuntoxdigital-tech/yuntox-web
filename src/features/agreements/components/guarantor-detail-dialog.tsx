import { describeConditions, type LoanQuote } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { KeyValues } from '@/shared/ui/key-values';
import { LoanTotal } from '@/shared/ui/loan-total';

interface GuarantorDetailDialogProps {
  isOpen: boolean;
  quote: LoanQuote;
  onClose: () => void;
}

/** Read only, the whole schedule and no requirements. */
export function GuarantorDetailDialog({ isOpen, quote, onClose }: GuarantorDetailDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      title="Detalle del acuerdo"
      onClose={onClose}
      footer={<Button onClick={onClose}>Regresar</Button>}
    >
      <div className="space-y-4">
        <LoanTotal quote={quote} view="toPay" />
        <KeyValues items={describeConditions(quote)} />
        <InstallmentTable quote={quote} isFull />
      </div>
    </Dialog>
  );
}
