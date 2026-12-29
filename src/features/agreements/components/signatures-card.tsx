'use client';

import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { PersonRow } from '@/shared/ui/person-row';
import { SignatureBadge } from '@/shared/ui/signature-badge';
import { participants } from '../domain/party-names';
import { canOperate, isFullySigned, requiredSignatures } from '../domain/rules';
import { signingWaitingOn } from '../domain/signing-reading';
import { signedAt } from './signed-at';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

/** The guarantor does not see steps 1 and 2, so its signatures are not the third one. */
export const signaturesTitle = (agreement: Agreement): string =>
  canOperate(agreement) ? '3. Firmas' : 'Estado de intervinientes';

export interface SignatureStepProps {
  agreement: Agreement;
  action: AgreementAction;
}

/** Read only: people sign with the provider, never here. */
export function SignaturesCard({ agreement }: Pick<SignatureStepProps, 'agreement'>) {
  const parties = requiredSignatures(agreement);
  const { signatures } = agreement.progress;
  const waitingOn = signingWaitingOn(agreement);
  return (
    <Card title={signaturesTitle(agreement)}>
      {parties.length === 0 ? (
        <p className="text-sm text-muted">El nivel básico no requiere firma electrónica.</p>
      ) : (
        <div className="space-y-4">
          <ul className="divide-y divide-line">
            {participants(agreement)
              .filter(({ party }) => parties.includes(party))
              .map(({ party, name, role, isOwn }) => (
                <PersonRow key={party} name={name} role={role} isOwn={isOwn}>
                  <SignatureBadge
                    state={signatures.includes(party) ? 'signed' : 'pending'}
                    at={signedAt(agreement, party)}
                  />
                </PersonRow>
              ))}
          </ul>
          {waitingOn.length > 0 ? (
            <Notice title="En espera de datos">
              {waitingOn.length > 1 || waitingOn[0]?.startsWith('los ') ? 'Faltan' : 'Falta'}{' '}
              {waitingOn.join(', ')}.
            </Notice>
          ) : null}
          {isFullySigned(agreement) ? null : (
            <Notice {...(agreement.isInitiator ? { tone: 'warning' as const } : {})}>
              {agreement.isInitiator
                ? 'La firma electrónica no está disponible en este momento.'
                : `La firma la prepara ${agreement.initiatorName ?? 'quien inició el acuerdo'}.`}
            </Notice>
          )}
        </div>
      )}
    </Card>
  );
}
