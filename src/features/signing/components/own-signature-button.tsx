import type { SessionSigner } from '@/shared/domain/signing';
import { Button } from '@/shared/ui/button';
import { ExternalButtonLink } from '@/shared/ui/external-button-link';

/** The main action of whoever still has to sign: closed until it read what it signs. */
export function OwnSignatureButton({ signer, canSignNow }: { signer: SessionSigner; canSignNow: boolean }) {
  const { signUrl, name, hasSigned } = signer;
  if (hasSigned) return null;
  if (!canSignNow || !signUrl)
    return (
      <Button fullWidth disabled>
        Firmar documento
      </Button>
    );
  return (
    <ExternalButtonLink href={signUrl} fullWidth>
      Firmar documento<span className="sr-only"> como {name} (abre DIGID en otra pestaña)</span>
    </ExternalButtonLink>
  );
}
