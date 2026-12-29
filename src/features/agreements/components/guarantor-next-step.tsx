import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { canSubmitGuarantorProof, isSignatureDue } from '../domain/rules';
import type { Agreement } from '../domain/types';

/** The guarantor only delivers its data and signs. */
export function GuarantorNextStep({ agreement }: { agreement: Agreement }) {
  const { folio, progress } = agreement;
  if (canSubmitGuarantorProof(agreement) && progress.guarantor === 'accepted')
    return (
      <ButtonLink href={ROUTES.guarantorData(folio)} fullWidth>
        Completar mis datos
      </ButtonLink>
    );
  if (isSignatureDue(agreement, 'guarantor'))
    return (
      <ButtonLink href={ROUTES.formalize(folio)} fullWidth>
        Ir a firmar
      </ButtonLink>
    );
  return (
    <p className="text-sm text-muted">Participas como aval: puedes consultar el acuerdo, no modificarlo.</p>
  );
}
