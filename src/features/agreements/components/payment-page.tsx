'use client';

import { useEffect, useState } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { usePaymentView } from '../data/payment-queries';
import { PaymentStateView } from './payment-state-view';
import type { PaymentReturn } from './payment-texts';

/** How long the page says it is confirming a payment that only the address mentions. */
const CONFIRMATION_WAIT_MS = 120_000;

interface PaymentPageProps {
  token: string;
  /** How the person came back from the provider page. It never decides whether it was paid. */
  cameBack: PaymentReturn;
}

export function PaymentPage({ token, cameBack }: PaymentPageProps) {
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    if (cameBack !== 'success') return;
    const timer = setTimeout(() => setIsLate(true), CONFIRMATION_WAIT_MS);
    return () => clearTimeout(timer);
  }, [cameBack]);
  const query = usePaymentView(token, cameBack === 'success' && !isLate);
  return (
    <div className="mx-auto max-w-xl">
      {query.isLoadingError && !query.isFetching ? <PageHeader title="No pudimos consultar el pago" /> : null}
      <QueryState query={query}>
        {(view) => (
          <>
            <PaymentStateView
              token={token}
              cameBack={cameBack}
              view={view}
              isLate={isLate}
              onAskAgain={() => void query.refetch()}
            />
            {IS_DEMO ? (
              <div className="mt-4">
                <Notice>Demostración: no se cobra nada y la liga solo funciona en este navegador.</Notice>
              </div>
            ) : null}
          </>
        )}
      </QueryState>
    </div>
  );
}
