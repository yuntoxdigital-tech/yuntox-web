'use client';

import { peopleOf, type SigningParty, type SigningSession } from '@/shared/domain/signing';
import { Notice } from '@/shared/ui/notice';
import { CancelSigningButton } from './cancel-signing-button';
import { DocumentItem } from './document-item';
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
  const { reference, documents, status } = session;
  const hasStarted = documents.some(({ signers }) => signers.some(({ hasSigned }) => hasSigned));
  const order = details.map(({ party }) => party);
  const listed = peopleOf(session).sort(
    (one, other) => order.indexOf(one.party) - order.indexOf(other.party),
  );
  const next = documents.find(({ signers }) =>
    signers.some(({ party, hasSigned }) => party === ownParty && !hasSigned),
  );
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {listed.map((person) => (
          <SignerItem
            key={person.party}
            reference={reference}
            person={person}
            isPartial={person.missing.length > 0 && person.missing.length < documents.length}
            detail={details.find(({ party }) => party === person.party)}
            isOwn={person.party === ownParty}
            canInvite={isPreparer}
          />
        ))}
      </ul>
      <div className="divide-y divide-line">
        {documents.map((document) => (
          <DocumentItem
            key={document.type}
            reference={reference}
            folio={folio}
            document={document}
            ownParty={ownParty}
            canSignNow={canSignNow}
            isNext={document === next}
          />
        ))}
      </div>
      {status === 'completed' ? (
        <Notice tone="success">Todas las personas firmaron.</Notice>
      ) : (
        <p role="status" className="text-sm text-muted">
          {isOutdated
            ? 'No pudimos actualizar el avance. Seguimos intentando.'
            : 'El avance se actualiza solo mientras esta página está abierta.'}
        </p>
      )}
      {hasStarted || !isPreparer ? null : <CancelSigningButton reference={reference} folio={folio} />}
    </div>
  );
}
