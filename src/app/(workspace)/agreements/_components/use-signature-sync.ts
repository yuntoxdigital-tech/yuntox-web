'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import type { AgreementAction } from '@/features/agreements/components/use-agreement-action';
import type { AgreementCommand } from '@/features/agreements/domain/lifecycle';
import {
  canPrepareDocuments,
  canSign,
  currentStatus,
  isDocumentPrepared,
} from '@/features/agreements/domain/rules';
import { isSigningLapsed, isSigningOverdue } from '@/features/agreements/domain/signing-deadline';
import type { Agreement } from '@/features/agreements/domain/types';
import { hasEnded } from '@/features/signing/data/signing-queries';
import { peopleOf, type SigningSession } from '@/shared/domain/signing';
import { businessDate, type IsoDate } from '@/shared/lib/dates';

type SessionQuery = Pick<
  UseQueryResult<SigningSession | null>,
  'data' | 'error' | 'dataUpdatedAt' | 'errorUpdatedAt'
>;

/**
 * Whether the time to sign ran out by the day DIGID answered, which may be before today: a kept answer says
 * nothing of what was signed afterwards. Unable to ask, nothing is closed.
 */
function hasLapsed(agreement: Agreement, { data, error }: SessionQuery, answeredOn: IsoDate): boolean {
  if (agreement.role === 'guarantor') return false;
  // Cancelled or gone at DIGID: nothing can be signed on it any more.
  if (hasEnded(error)) return isSigningOverdue(agreement, answeredOn);
  if (error || !data || data.reference !== agreement.progress.document) return false;
  return isSigningLapsed(agreement, data, answeredOn);
}

/** The document was cancelled or is gone: what was signed on it stops counting. */
function voiding(agreement: Agreement, answeredOn: IsoDate): AgreementCommand | null {
  // Past the deadline the guarantor leaves it to the parties: voiding would take the deadline away.
  if (agreement.role === 'guarantor' && isSigningOverdue(agreement, answeredOn)) return null;
  return agreement.status === 'accepted' && isDocumentPrepared(agreement) ? { type: 'voidDocuments' } : null;
}

/** What the agreement does not know yet of what DIGID reports, one thing at a time. */
export function pendingRecord(agreement: Agreement, query: SessionQuery): AgreementCommand | null {
  const session = query.data;
  const { document } = agreement.progress;
  // Closed by its dates: nothing else is recorded.
  if (currentStatus(agreement, businessDate()) === 'cancelled') return null;
  const answeredOn = businessDate(new Date(query.error ? query.errorUpdatedAt : query.dataUpdatedAt));
  if (hasLapsed(agreement, query, answeredOn)) return { type: 'expireSigning' };
  if (hasEnded(query.error) || (session === null && document !== undefined))
    return voiding(agreement, answeredOn);
  if (!session) return null;
  if (session.reference !== document && canPrepareDocuments(agreement))
    return { type: 'prepareDocuments', document: session.reference };
  // Somebody counts as signed with all the documents. The guarantor only records its own signature.
  const signer = peopleOf(session).find(
    ({ party, hasSigned }) =>
      hasSigned && canSign(agreement, party) && (agreement.role !== 'guarantor' || party === 'guarantor'),
  );
  return signer ? { type: 'sign', party: signer.party, signedAt: signer.signedAt } : null;
}

/** Records in the agreement what DIGID reports: each change makes a new version. */
export function useSignatureSync(
  agreement: Agreement,
  action: AgreementAction,
  query: SessionQuery,
  /** After the agreement was closed because the time to sign ran out. */
  onLapsed?: () => void,
): void {
  const lastAttempt = useRef('');
  const session = query.data;
  const command = pendingRecord(agreement, query);
  const key = command ? JSON.stringify(command) : '';

  useEffect(() => {
    // One attempt per version: a failure is reported once instead of repeating forever.
    const attempt = `${key}@${agreement.updatedAt}`;
    if (!key || action.isPending || lastAttempt.current === attempt) return;
    lastAttempt.current = attempt;
    const next = JSON.parse(key) as AgreementCommand;
    const signer =
      next.type === 'sign' && session ? peopleOf(session).find(({ party }) => party === next.party) : null;
    // Who signed is named; the rest is read from the screen itself.
    const success =
      signer && agreement.role !== 'guarantor' ? `DIGID confirmó la firma de ${signer.name}.` : '';
    const onDone = next.type === 'expireSigning' ? onLapsed : undefined;
    action.run(next, { success, isAutomatic: true, ...(onDone ? { onDone } : {}) });
  }, [key, agreement.updatedAt, agreement.role, action, session, onLapsed]);
}
