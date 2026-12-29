'use client';

import { notify } from '@/shared/ui/notify';
import type { SessionSigner, SigningParty } from '@/shared/domain/signing';
import { Button } from '@/shared/ui/button';
import { notifyError } from '@/shared/ui/notify-error';
import { PersonRow } from '@/shared/ui/person-row';
import { SignatureBadge } from '@/shared/ui/signature-badge';
import { useInviteSigner } from '../data/signing-queries';
import { SIGNING_MESSAGES } from './signing-messages';

/** The email may have left even though DIGID did not answer in time. */
const INVITATION_MESSAGES = {
  ...SIGNING_MESSAGES,
  'signing-timeout': 'No sabemos si el correo salió. Confirma con la persona antes de enviarlo otra vez.',
};

/** What the agreement knows of a person that signs. */
export interface SignerDetail {
  party: SigningParty;
  role: string;
  /** When the signature was recorded, already written for the screen. */
  signedAt?: string | undefined;
}

interface SignerItemProps {
  reference: string;
  signer: SessionSigner;
  detail: SignerDetail | undefined;
  isOwn: boolean;
  /** Who prepared the signing can have DIGID email the others. */
  canInvite: boolean;
}

export function SignerItem({ reference, signer, detail, isOwn, canInvite }: SignerItemProps) {
  const { party, name, hasSigned } = signer;
  const invite = useInviteSigner(reference);
  const sendInvitation = () =>
    invite.mutate(party, {
      onSuccess: () => notify('success', `DIGID aceptó la solicitud de correo para ${name}.`),
      onError: (error) => notifyError(error, INVITATION_MESSAGES),
    });

  return (
    <PersonRow name={name} role={detail?.role ?? ''} isOwn={isOwn}>
      <SignatureBadge
        state={hasSigned ? 'signed' : 'pending'}
        at={hasSigned ? detail?.signedAt : undefined}
      />
      {!hasSigned && !isOwn && canInvite ? (
        <Button variant="secondary" isLoading={invite.isPending} onClick={sendInvitation}>
          Enviar por correo
        </Button>
      ) : null}
    </PersonRow>
  );
}
