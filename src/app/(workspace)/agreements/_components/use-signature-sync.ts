'use client';

import { useEffect, useRef } from 'react';
import type { AgreementAction } from '@/features/agreements/components/use-agreement-action';
import type { AgreementCommand } from '@/features/agreements/domain/lifecycle';
import { canPrepareDocuments, canSign, isDocumentPrepared } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import type { SigningSession } from '@/shared/domain/signing';

/** What the agreement does not know yet of what DIGID reports, one thing at a time. */
function pendingRecord(
  agreement: Agreement,
  session: SigningSession | null | undefined,
  isEnded: boolean,
): AgreementCommand | null {
  const { document } = agreement.progress;
  // Cancelled or gone: what was signed on it stops counting.
  if (isEnded || (session === null && document !== undefined))
    return agreement.status === 'accepted' && isDocumentPrepared(agreement)
      ? { type: 'voidDocuments' }
      : null;
  if (!session) return null;
  if (session.reference !== document && canPrepareDocuments(agreement))
    return { type: 'prepareDocuments', document: session.reference };
  // The guarantor only records its own signature; the parties record the rest.
  const signer = session.signers.find(
    ({ party, hasSigned }) =>
      hasSigned && canSign(agreement, party) && (agreement.role !== 'guarantor' || party === 'guarantor'),
  );
  return signer ? { type: 'sign', party: signer.party } : null;
}

/** Records in the agreement what DIGID reports: each change makes a new version. */
export function useSignatureSync(
  agreement: Agreement,
  action: AgreementAction,
  session: SigningSession | null | undefined,
  isEnded: boolean,
): void {
  const lastAttempt = useRef('');
  const command = pendingRecord(agreement, session, isEnded);
  const key = command ? JSON.stringify(command) : '';

  useEffect(() => {
    // One attempt per version: a failure is reported once instead of repeating forever.
    const attempt = `${key}@${agreement.updatedAt}`;
    if (!key || action.isPending || lastAttempt.current === attempt) return;
    lastAttempt.current = attempt;
    const next = JSON.parse(key) as AgreementCommand;
    const signer = next.type === 'sign' ? session?.signers.find(({ party }) => party === next.party) : null;
    // Who signed is named; the rest is read from the screen itself.
    const success =
      signer && agreement.role !== 'guarantor' ? `DIGID confirmó la firma de ${signer.name}.` : '';
    action.run(next, { success, isAutomatic: true });
  }, [key, agreement.updatedAt, agreement.role, action, session]);
}
