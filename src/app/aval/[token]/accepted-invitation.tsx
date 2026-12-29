'use client';

import { guarantorInvitationRepository } from '@/features/agreements/data/guarantor-invitation-repository';
import type { Agreement } from '@/features/agreements/domain/types';
import { ConfirmedAccountForm } from '@/features/auth/components/confirmed-account-form';
import { consentRepository } from '@/features/legal/data/consent-repository';
import { ROUTES } from '@/shared/config/routes';
import { GENERAL_DOCUMENTS } from '@/shared/domain/consent';
import { ButtonLink } from '@/shared/ui/button-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

/** After accepting: with the account of the invited phone, or making it. */
export function AcceptedInvitation({
  token,
  account,
  agreement,
}: {
  token: string;
  account: string | null;
  agreement: Agreement;
}) {
  const phone = agreement.guarantorContact?.whatsapp ?? '';
  const next = ROUTES.guarantorData(agreement.folio);
  if (account === phone)
    return (
      <EmptyState
        isPage
        title="Ya eres aval de este acuerdo"
        description="Completa tus datos para que puedan firmar."
        action={
          <ButtonLink
            href={agreement.progress.guarantor === 'accepted' ? next : ROUTES.agreement(agreement.folio)}
          >
            {agreement.progress.guarantor === 'accepted' ? 'Completar mis datos' : 'Ver acuerdo'}
          </ButtonLink>
        }
      />
    );
  if (account)
    return (
      <EmptyState
        isPage
        title="Entra con el celular invitado"
        description="Esta sesión es de otra cuenta. Cierra sesión y abre la liga de nuevo."
        action={<ButtonLink href={ROUTES.home}>Ir a mi inicio</ButtonLink>}
      />
    );
  return (
    <>
      <PageHeader
        title="Aceptaste ser aval"
        description="Crea tu cuenta para completar tus datos y firmar. No necesitas otro código."
      />
      <ConfirmedAccountForm
        phone={phone}
        confirmed={() => guarantorInvitationRepository.account(token)}
        returnTo={ROUTES.guarantorInvite(token)}
        // A full load, so every screen starts with the account that was just created.
        onCreated={async () => {
          // Accepted just above, so it is not asked again. If it cannot be saved, the next screen asks.
          await consentRepository.accept(GENERAL_DOCUMENTS).catch(() => undefined);
          window.location.assign(next);
        }}
      />
    </>
  );
}
