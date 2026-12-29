import { formatDate, formatMoment } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { ExternalButtonLink } from '@/shared/ui/external-button-link';
import { Notice } from '@/shared/ui/notice';
import { PersonRow } from '@/shared/ui/person-row';
import { SignatureBadge } from '@/shared/ui/signature-badge';
import { partyLabel } from '../domain/labels';
import { participants } from '../domain/party-names';
import { ownPartyOf } from '../domain/rules';
import { SAFEGUARDS } from '../domain/safeguards';
import type { SigningState, SigningStatus } from '../domain/signing-status';
import type { Agreement } from '../domain/types';

const DOCUMENT_NOTICES: Partial<
  Record<SigningState, { tone: 'success' | 'warning' | 'error'; text: string }>
> = {
  completed: { tone: 'success', text: 'Todas las personas firmaron.' },
  rejected: { tone: 'error', text: 'El documento fue rechazado.' },
  expired: { tone: 'warning', text: 'Se venció el plazo para firmar.' },
  cancelled: { tone: 'warning', text: 'La firma se canceló.' },
};

interface SigningDocumentsProps {
  agreement: Agreement;
  status: SigningStatus;
  canSignNow: boolean;
}

export function SigningDocuments({ agreement, status, canSignNow }: SigningDocumentsProps) {
  const own = ownPartyOf(agreement);
  const people = participants(agreement);
  return (
    <div className="space-y-5">
      {status.state === 'waitingData' ? (
        <Notice title="En espera de datos">
          {status.waitingOn?.length
            ? `Faltan datos de: ${status.waitingOn.map((party) => partyLabel(party, agreement)).join(', ')}.`
            : 'Todavía no se pueden preparar los documentos.'}
        </Notice>
      ) : null}
      {status.dueOn && status.state === 'pending' ? (
        <p className="text-sm text-muted">Fecha límite para firmar: {formatDate(status.dueOn)}.</p>
      ) : null}
      {status.documents.map((document) => {
        const notice = DOCUMENT_NOTICES[document.state];
        return (
          <section key={document.id} className="space-y-2">
            <h3 className="font-bold">{SAFEGUARDS[document.id].label}</h3>
            {notice ? (
              <Notice tone={notice.tone}>
                {notice.text} {document.reason}
              </Notice>
            ) : null}
            <ul className="divide-y divide-line">
              {document.signers.map((signer) => (
                <PersonRow
                  key={signer.party}
                  name={signer.name}
                  role={people.find(({ party }) => party === signer.party)?.role ?? ''}
                  isOwn={signer.party === own}
                  note={
                    signer.reason ? <span className="block text-sm text-muted">{signer.reason}</span> : null
                  }
                >
                  <SignatureBadge
                    state={signer.state}
                    at={signer.signedAt && formatMoment(signer.signedAt)}
                  />
                </PersonRow>
              ))}
            </ul>
            {document.signers.map(({ party, signUrl, state }) => {
              if (!signUrl) return null;
              return canSignNow ? (
                <ExternalButtonLink key={party} href={signUrl} fullWidth>
                  {state === 'identityFailed' ? 'Intentar de nuevo' : 'Firmar documento'}
                  <span className="sr-only"> {SAFEGUARDS[document.id].label} (abre otra pestaña)</span>
                </ExternalButtonLink>
              ) : (
                <Button key={party} fullWidth disabled>
                  Firmar documento
                </Button>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
