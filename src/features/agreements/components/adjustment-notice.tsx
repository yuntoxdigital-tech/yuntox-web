import { Notice } from '@/shared/ui/notice';
import { nounOf } from '../domain/noun';
import { isAwaitingCorrection } from '../domain/rules';
import type { Agreement } from '../domain/types';

export function AdjustmentNotice({ agreement }: { agreement: Agreement }) {
  const { counterpartyName, adjustmentComment } = agreement;
  if (!isAwaitingCorrection(agreement)) return null;
  const noun = nounOf(agreement);
  return (
    <Notice tone="warning" title={`${counterpartyName} solicitó ajustes a tu ${noun}.`}>
      <p>Modifica las condiciones y vuelve a enviarla para su confirmación.</p>
      {adjustmentComment ? <p className="mt-1 wrap-anywhere">«{adjustmentComment}»</p> : null}
    </Notice>
  );
}
