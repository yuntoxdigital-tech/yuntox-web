'use client';

import { useEffect, useRef } from 'react';
import type { AgreementAction } from '@/features/agreements/components/use-agreement-action';
import { canSign } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import type { SigningSession } from '@/shared/domain/signing';

/** Records in the agreement what DIGID reports, one person at a time because each change makes a new version. */
export function useSignatureSync(
  agreement: Agreement,
  action: AgreementAction,
  session: SigningSession | null | undefined,
): void {
  const lastAttempt = useRef('');
  const next = session?.signers.find(({ party, hasSigned }) => hasSigned && canSign(agreement, party));
  const party = next?.party;
  const name = next?.name;

  useEffect(() => {
    // One attempt per version: a failure is reported once instead of repeating forever.
    const attempt = `${party}@${agreement.updatedAt}`;
    if (!party || action.isPending || lastAttempt.current === attempt) return;
    lastAttempt.current = attempt;
    action.run(
      { type: 'sign', party },
      { success: `DIGID confirmó la firma de ${name}.`, isAutomatic: true },
    );
  }, [party, name, agreement.updatedAt, action]);
}
