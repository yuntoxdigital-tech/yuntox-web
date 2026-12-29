'use client';

import type { SigningParty, SigningSession } from '@/shared/domain/signing';
import { Notice } from '@/shared/ui/notice';
import { CancelSigningButton } from './cancel-signing-button';
import { OwnSignatureButton } from './own-signature-button';
import { SignedPackageButton } from './signed-package-button';
import { SignerItem, type SignerDetail } from './signer-item';

interface SigningProgressProps {
  session: SigningSession;
  folio: string;
  /** The last attempt to update failed. */
  isOutdated: boolean;
  ownParty: SigningParty;
  /** Who prepared the document can invite the others and cancel it. */
  isPreparer: boolean;
  canSignNow: boolean;
  /** In the order they are listed. */
  details: readonly SignerDetail[];
}

export function SigningProgress(props: SigningProgressProps) {
  const { session, folio, isOutdated, ownParty, isPreparer, canSignNow, details } = props;
  const { reference, signers, status } = session;
  const hasStarted = signers.some(({ hasSigned }) => hasSigned);
  const order = details.map(({ party }) => party);
  const listed = [...signers].sort((one, other) => order.indexOf(one.party) - order.indexOf(other.party));
  const own = signers.find(({ party }) => party === ownParty);
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {listed.map((signer) => (
          <SignerItem
            key={signer.party}
            reference={reference}
            signer={signer}
            detail={details.find(({ party }) => party === signer.party)}
            isOwn={signer.party === ownParty}
            canInvite={isPreparer}
          />
        ))}
      </ul>
      {own ? <OwnSignatureButton signer={own} canSignNow={canSignNow} /> : null}
      {status === 'completed' ? (
        <>
          <Notice tone="success">Todas las personas firmaron.</Notice>
          <SignedPackageButton reference={reference} folio={folio} />
        </>
      ) : (
        <p className="text-sm text-muted">
          {isOutdated
            ? 'No pudimos actualizar el avance. Seguimos intentando.'
            : 'El avance se actualiza solo mientras esta página está abierta.'}
        </p>
      )}
      {hasStarted || !isPreparer ? null : <CancelSigningButton reference={reference} folio={folio} />}
    </div>
  );
}
