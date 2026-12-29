import { ShieldCheck } from 'lucide-react';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { businessDate } from '@/shared/lib/dates';
import { formalizationStep } from '../domain/formalization-step';
import {
  canSubmitDocuments,
  formalizationPendingOn,
  isDocumentsComplete,
  isInvitationExpired,
} from '../domain/rules';
import type { Agreement } from '../domain/types';

/** When the guarantor cannot be waited for, the button says what to do about it. */
function label(agreement: Agreement): string {
  const today = businessDate();
  if (formalizationStep(agreement, today) !== 'guarantor') return 'Continuar a formalización';
  return isInvitationExpired(agreement, today) ? 'Reenviar o proponer otro aval' : 'Proponer otro aval';
}

/** Continue with it, or who is being waited for when it is not up to this person. */
export function FormalizationStep({ agreement }: { agreement: Agreement }) {
  const waitingFor = formalizationPendingOn(agreement);
  if (waitingFor) {
    const pending = <>Formalización pendiente por el {waitingFor}.</>;
    if (!canSubmitDocuments(agreement) || isDocumentsComplete(agreement))
      return <p className="font-semibold">{pending}</p>;
    // What this person can do comes first; what waits for the other one, after it.
    return (
      <div className="space-y-2">
        <ButtonLink href={ROUTES.files(agreement.folio)} fullWidth>
          Subir documentos
        </ButtonLink>
        <p className="text-sm text-muted">{pending}</p>
      </div>
    );
  }
  return (
    <ButtonLink href={ROUTES.formalize(agreement.folio)} icon={ShieldCheck} fullWidth>
      {label(agreement)}
    </ButtonLink>
  );
}
