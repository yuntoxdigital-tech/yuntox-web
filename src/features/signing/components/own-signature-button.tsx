import { useCallback } from 'react';
import { DOCUMENT_NAMES, type SessionSigner, type SignableDocument } from '@/shared/domain/signing';
import { Button } from '@/shared/ui/button';
import { focusWhenFree } from '@/shared/ui/after-loading';
import { ExternalButtonLink } from '@/shared/ui/external-button-link';

interface OwnSignatureButtonProps {
  signer: SessionSigner;
  type: SignableDocument;
  canSignNow: boolean;
  /** The one to sign now stands out from the ones that come after. */
  isNext: boolean;
}

/** The action of whoever still has to sign a document: closed until it read what it signs. */
export function OwnSignatureButton({ signer, type, canSignNow, isNext }: OwnSignatureButtonProps) {
  const { signUrl, name } = signer;
  const { label } = DOCUMENT_NAMES[type];
  const variant = isNext ? 'primary' : 'secondary';
  // It goes away once DIGID confirms the signature. Had it the focus, the next one to sign takes it.
  const keepFocus = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    return () => {
      if (!node.contains(document.activeElement)) return;
      const card = node.closest('section[aria-labelledby]');
      focusWhenFree(() => card?.querySelector<HTMLElement>('[data-sign] a') ?? card?.querySelector('h2'));
    };
  }, []);
  return (
    <div ref={keepFocus} data-sign>
      {!canSignNow || !signUrl ? (
        <Button variant={variant} fullWidth disabled>
          Firmar documento<span className="sr-only">: {label}</span>
        </Button>
      ) : (
        <ExternalButtonLink href={signUrl} variant={variant} fullWidth>
          Firmar documento
          <span className="sr-only">
            : {label}, como {name} (abre DIGID en otra pestaña)
          </span>
        </ExternalButtonLink>
      )}
    </div>
  );
}
