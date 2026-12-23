'use client';

import type { SigningSession } from '@/shared/domain/signing';
import { Notice } from '@/shared/ui/notice';
import { CancelSigningButton } from './cancel-signing-button';
import { SignedPackageButton } from './signed-package-button';
import { SignerItem } from './signer-item';

interface SigningProgressProps {
  session: SigningSession;
  folio: string;
  /** The last attempt to update failed. */
  isOutdated: boolean;
}

export function SigningProgress({ session, folio, isOutdated }: SigningProgressProps) {
  const { reference, signers, status } = session;
  const hasStarted = signers.some(({ hasSigned }) => hasSigned);
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {signers.map((signer) => (
          <SignerItem key={signer.party} reference={reference} signer={signer} />
        ))}
      </ul>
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
      {hasStarted ? null : <CancelSigningButton reference={reference} folio={folio} />}
    </div>
  );
}
