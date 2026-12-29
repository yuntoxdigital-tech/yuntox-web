import { IS_DEMO } from '@/shared/config/env';
import { Notice } from '@/shared/ui/notice';
import { isReinforced, type SafeguardId } from '../domain/safeguards';

/** The legend of signed documents, or the warning that nothing gets signed. */
export function LegalNotices({ safeguards }: { safeguards: readonly SafeguardId[] }) {
  if (!isReinforced(safeguards))
    return (
      <Notice>
        Acuerdo de confianza: no elegiste contrato, pagaré, aval ni garantía, así que este acuerdo no lleva
        firma electrónica.
      </Notice>
    );
  return (
    <Notice>
      La firma se hace con DIGID.
      {IS_DEMO
        ? ' En esta demostración es de prueba: no tiene validez jurídica ni certificado NOM-151.'
        : null}
    </Notice>
  );
}
