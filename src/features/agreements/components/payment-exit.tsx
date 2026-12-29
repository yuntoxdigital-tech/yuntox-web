'use client';

import { loginPath, ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { useIsSignedIn } from '@/shared/ui/use-is-signed-in';

/** Where to go when there is nothing left to pay here. */
export function PaymentExit({ folio }: { folio: string | undefined }) {
  const isSignedIn = useIsSignedIn();
  const destination = folio ? ROUTES.agreement(folio) : ROUTES.home;
  const own = folio ? 'Ir a mi acuerdo' : 'Ir a mi cuenta';
  return (
    <ButtonLink href={isSignedIn ? destination : loginPath(destination)} fullWidth>
      {isSignedIn ? own : 'Entrar'}
    </ButtonLink>
  );
}
