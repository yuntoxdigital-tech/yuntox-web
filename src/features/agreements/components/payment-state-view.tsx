import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import type { PaymentView } from '../domain/payment';
import { PaymentExit } from './payment-exit';
import { PaymentSummary } from './payment-summary';
import { paymentHeading, type PaymentReturn } from './payment-texts';

interface PaymentStateViewProps {
  token: string;
  cameBack: PaymentReturn;
  view: PaymentView;
  isLate: boolean;
  onAskAgain: () => void;
}

/** What the page says for the state the API gives, however the person got here. */
export function PaymentStateView({ token, cameBack, view, isLate, onAskAgain }: PaymentStateViewProps) {
  // Back from paying and not confirmed yet: no button to pay again for a while.
  const isConfirming = view.state === 'pending' && cameBack === 'success' && !isLate;
  const state = isConfirming ? 'processing' : view.state;
  const isOpen = state === 'pending' || state === 'processing';
  return (
    <>
      <div role="status">
        <PageHeader {...paymentHeading(state, cameBack)} />
      </div>
      {view.state === 'pending' && cameBack === 'failed' ? (
        <div className="mb-4">
          <Notice tone="warning">
            No terminaste el pago en esta página. Si ya pagaste, espera la confirmación.
          </Notice>
        </div>
      ) : null}
      {isLate && isOpen ? (
        <div className="mb-4 space-y-3">
          <Notice>Todavía no recibimos la confirmación. Si ya pagaste, no pagues de nuevo.</Notice>
          <Button fullWidth onClick={onAskAgain}>
            Volver a consultar
          </Button>
        </div>
      ) : null}
      {isOpen ? (
        <PaymentSummary token={token} view={view} canPay={state === 'pending'} isSecondary={isLate} />
      ) : (
        <div className="space-y-4">
          {view.folio ? <p className="font-semibold wrap-anywhere">Folio {view.folio}</p> : null}
          <PaymentExit folio={view.folio} />
        </div>
      )}
    </>
  );
}
