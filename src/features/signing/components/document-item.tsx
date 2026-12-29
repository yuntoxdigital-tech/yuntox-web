import {
  DOCUMENT_NAMES,
  type SessionDocument,
  type SigningParty,
  type SigningSession,
} from '@/shared/domain/signing';
import { SignatureBadge } from '@/shared/ui/signature-badge';
import { OwnSignatureButton } from './own-signature-button';
import { SignedPackageButton } from './signed-package-button';

interface DocumentItemProps {
  reference: SigningSession['reference'];
  folio: string;
  document: SessionDocument;
  ownParty: SigningParty;
  canSignNow: boolean;
  /** The first document that this person still has to sign. */
  isNext: boolean;
}

/** One document: how it stands for who is looking, who is missing and what can be done with it. */
export function DocumentItem({
  reference,
  folio,
  document,
  ownParty,
  canSignNow,
  isNext,
}: DocumentItemProps) {
  const { type, status, signers } = document;
  const own = signers.find(({ party }) => party === ownParty);
  const missing = signers.filter(({ hasSigned }) => !hasSigned).map(({ name }) => name);
  return (
    <section className="space-y-2 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 font-bold">{DOCUMENT_NAMES[type].label}</h3>
        {own ? <SignatureBadge state={own.hasSigned ? 'signed' : 'pending'} /> : null}
      </div>
      <p className="text-sm text-muted">
        {missing.length > 0 ? `Falta la firma de: ${missing.join(', ')}.` : 'Firmado por todas las personas.'}
      </p>
      {own && !own.hasSigned ? (
        <OwnSignatureButton signer={own} type={type} canSignNow={canSignNow} isNext={isNext} />
      ) : null}
      {status === 'completed' ? (
        <SignedPackageButton reference={reference} folio={folio} type={type} />
      ) : null}
    </section>
  );
}
