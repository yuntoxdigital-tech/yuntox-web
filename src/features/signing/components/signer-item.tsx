'use client';

import { notify } from '@/shared/ui/notify';
import type { SessionSigner } from '@/shared/domain/signing';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { ExternalTextLink } from '@/shared/ui/external-text-link';
import { notifyError } from '@/shared/ui/notify-error';
import { useInviteSigner } from '../data/signing-queries';
import { SIGNING_MESSAGES } from './signing-messages';

/** The email may have left even though DIGID did not answer in time. */
const INVITATION_MESSAGES = {
  ...SIGNING_MESSAGES,
  'signing-timeout': 'No sabemos si el correo salió. Confirma con la persona antes de enviarlo otra vez.',
};

export function SignerItem({ reference, signer }: { reference: string; signer: SessionSigner }) {
  const { party, name, signUrl, hasSigned } = signer;
  const invite = useInviteSigner(reference);
  const sendInvitation = () =>
    invite.mutate(party, {
      onSuccess: () => notify('success', `DIGID aceptó la solicitud de correo para ${name}.`),
      onError: (error) => notifyError(error, INVITATION_MESSAGES),
    });

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <p className="min-w-0 font-semibold">{name}</p>
      {hasSigned ? (
        <Badge tone="success">Firmado</Badge>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <ExternalTextLink href={signUrl}>
            Firmar<span className="sr-only"> como {name} (abre DIGID en otra pestaña)</span>
          </ExternalTextLink>
          <Button variant="secondary" isLoading={invite.isPending} onClick={sendInvitation}>
            Enviar por correo
          </Button>
        </div>
      )}
    </li>
  );
}
