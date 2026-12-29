'use client';

import { IS_DEMO } from '@/shared/config/env';
import { ROUTES, withDestination } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import type { LinkView } from '../domain/share-link';

/** What the person can do from a link when there is nothing to answer on this page. */
export function SharedLinkStep({
  view,
  token,
  isSignedIn,
}: {
  view: LinkView;
  token: string;
  isSignedIn: boolean;
}) {
  const here = ROUTES.shared(token);
  if (view.folio)
    return (
      <>
        <ButtonLink href={ROUTES.agreement(view.folio)}>Ver mi acuerdo</ButtonLink>
        {/* Signing out would delete the data of this browser, so the demo changes account without it. */}
        {IS_DEMO && view.state === 'valid' ? (
          <ButtonLink href={withDestination(ROUTES.login, here)} variant="ghost">
            Probar con otra cuenta
          </ButtonLink>
        ) : null}
      </>
    );
  if (view.joinedFolio)
    return (
      <>
        <ButtonLink href={ROUTES.agreement(view.joinedFolio)}>Ver el acuerdo</ButtonLink>
      </>
    );
  if (view.state === 'closed' && !isSignedIn)
    return (
      <>
        <ButtonLink href={withDestination(ROUTES.login, here)}>Ya tengo cuenta</ButtonLink>
        <ButtonLink href={ROUTES.landing} variant="ghost">
          Ir a Inicio
        </ButtonLink>
      </>
    );
  if (view.state !== 'valid')
    return <ButtonLink href={isSignedIn ? ROUTES.home : ROUTES.landing}>Ir a Inicio</ButtonLink>;
  if (isSignedIn)
    return (
      <>
        <p>No pudimos mostrar las condiciones en esta cuenta. Intenta abrir la liga de nuevo.</p>
        <ButtonLink href={ROUTES.home}>Ir al inicio</ButtonLink>
      </>
    );
  return (
    <>
      <p>Para verla completa y responder necesitas una cuenta. Después volverás a esta página.</p>
      <ButtonLink href={withDestination(ROUTES.register, here)}>Crear cuenta</ButtonLink>
      <ButtonLink href={withDestination(ROUTES.login, here)} variant="secondary">
        Ya tengo cuenta
      </ButtonLink>
    </>
  );
}
