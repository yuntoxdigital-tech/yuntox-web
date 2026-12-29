'use client';

import { CreditCard } from 'lucide-react';
import { useEffect } from 'react';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { notifyError } from '@/shared/ui/notify-error';
import { useCheckout } from '../data/payment-queries';

interface PayButtonProps {
  token: string;
  totalCents: number;
  /** Asking for the confirmation again comes first. */
  isSecondary?: boolean;
}

export function PayButton({ token, totalCents, isSecondary }: PayButtonProps) {
  const checkout = useCheckout(token);
  const { reset } = checkout;
  // A page brought back from memory when going back still has the button pressed.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [reset]);
  return (
    <Button
      variant={isSecondary ? 'secondary' : 'primary'}
      icon={CreditCard}
      fullWidth
      // Stays pressed while the browser leaves, so it cannot start twice.
      isLoading={checkout.isPending || checkout.isSuccess}
      onClick={() =>
        checkout.mutate(undefined, {
          onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
          onError: (error) => notifyError(error, { 'not-payable': 'Este pago ya no está disponible.' }),
        })
      }
    >
      Continuar al pago · {formatMoney(totalCents)} MXN
    </Button>
  );
}
