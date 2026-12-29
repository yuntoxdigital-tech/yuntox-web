'use client';

import { usePathname } from 'next/navigation';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { useIsSignedIn } from '@/shared/ui/use-is-signed-in';

/** The links of a visitor also lead to the account, so they stay until the session is known. */
export function AccountLinks() {
  const isSignedIn = useIsSignedIn();
  // A shared link has its own "Crear cuenta", the only solid one there.
  const isSharedLink = usePathname().startsWith(ROUTES.shared(''));

  if (isSignedIn) return <ButtonLink href={ROUTES.home}>Ir a mi cuenta</ButtonLink>;
  return (
    <>
      {/* Signed-in people land on their space; everyone else is sent to sign in. */}
      <ButtonLink href={ROUTES.home} variant="ghost">
        Entrar
      </ButtonLink>
      {isSharedLink ? null : (
        <span className="hidden min-[420px]:block">
          <ButtonLink href={ROUTES.register}>Crear cuenta</ButtonLink>
        </span>
      )}
    </>
  );
}
