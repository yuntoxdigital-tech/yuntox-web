import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { Notice } from '@/shared/ui/notice';
import { signedDocumentNames } from '../domain/requirements';
import {
  canReviewDocuments,
  canSubmitDocuments,
  feeTotalCents,
  isClosed,
  isDocumentsComplete,
  isDossierComplete,
  requiredEvidence,
} from '../domain/rules';
import type { Agreement } from '../domain/types';

/** What the documents still hold back, said without naming the payment. */
function missingText(agreement: Agreement): string | null {
  const names = signedDocumentNames(agreement);
  const isPaid = feeTotalCents(agreement) > 0 && agreement.progress.feePaidWith !== null;
  if (!isPaid || !names || isDocumentsComplete(agreement)) return null;
  return agreement.role === 'borrower'
    ? `Faltan documentos para generar el ${names}. Súbelos para continuar.`
    : `Faltan documentos del prestatario para generar el ${names}.`;
}

/** Where the documents stand and where to deliver or read them. */
export function RequirementsFooter({
  agreement,
  isSecondary,
}: {
  agreement: Agreement;
  isSecondary?: boolean;
}) {
  if (requiredEvidence(agreement).length === 0) return null;
  const isComplete = isDocumentsComplete(agreement);
  const delivers = canSubmitDocuments(agreement) && !isComplete;
  const missing = missingText(agreement);
  const readLabel = canReviewDocuments(agreement) ? 'Revisar documentos' : 'Ver documentos';
  return (
    <div className="mt-3 space-y-3">
      {isDossierComplete(agreement) && !isClosed(agreement) ? (
        <Notice tone="success" title="Documentación completa" />
      ) : null}
      {missing ? <Notice tone="warning">{missing}</Notice> : null}
      <ButtonLink
        href={ROUTES.files(agreement.folio)}
        variant={delivers && !isSecondary ? 'primary' : 'secondary'}
        fullWidth
      >
        {delivers ? 'Subir documentos' : readLabel}
      </ButtonLink>
    </div>
  );
}
