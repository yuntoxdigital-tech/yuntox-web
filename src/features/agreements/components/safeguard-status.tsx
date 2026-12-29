import { Badge } from '@/shared/ui/badge';
import { documentStatus } from '../domain/requirements';
import {
  isFinished,
  isFullySigned,
  isSafeguardReady,
  isVerifiedWhenSigning,
  requiredSignatures,
} from '../domain/rules';
import { SAFEGUARDS, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

export function SafeguardStatus({ agreement, id }: { agreement: Agreement; id: SafeguardId }) {
  // Only described: there is nothing to deliver or wait for.
  if (SAFEGUARDS[id].kind === 'asset') return null;
  const isReady = isSafeguardReady(agreement, id);
  // Once everybody signed, the contract and the promissory note say so.
  if (
    SAFEGUARDS[id].kind === 'document' &&
    requiredSignatures(agreement).length > 0 &&
    isFullySigned(agreement)
  )
    return <Badge tone="success">Firmado</Badge>;
  // On a finished agreement nothing is pending: what was asked for and what was delivered.
  if (isFinished(agreement))
    return isReady ? <Badge tone="success">Entregado</Badge> : <Badge>Solicitado</Badge>;
  if (isReady) return <Badge tone="success">Listo</Badge>;
  // Nobody delivers these: they need the payment and the documents first.
  if (SAFEGUARDS[id].kind === 'document') return <Badge tone="primary">Se genera al formalizar</Badge>;
  if (isVerifiedWhenSigning(agreement, id))
    return <Badge tone="primary">Se verifica con DIGID al firmar</Badge>;
  return documentStatus(agreement, id) === 'rejected' ? (
    <Badge tone="danger">Rechazado</Badge>
  ) : (
    <Badge>Pendiente</Badge>
  );
}
