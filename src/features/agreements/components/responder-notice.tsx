import { Notice } from '@/shared/ui/notice';
import { canCancel, isOwner } from '../domain/rules';
import { isReinforced } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

/** Whoever answered first is the other party: who started reads their name, to undo it if it is not them. */
export function ResponderNotice({ agreement }: { agreement: Agreement }) {
  if (!isOwner(agreement) || !agreement.responderName) return null;
  return (
    <Notice title={`Respondió desde su cuenta: ${agreement.responderName}`}>
      La primera cuenta que responde queda como la otra parte.
      {agreement.responderPhoneEnding ? ` Su celular termina en ${agreement.responderPhoneEnding}.` : ''}
      {canCancel(agreement)
        ? ` Si no es la persona que esperabas, cancela el acuerdo${isReinforced(agreement.safeguards) ? ' antes de pagar' : ''}.`
        : ''}
    </Notice>
  );
}
