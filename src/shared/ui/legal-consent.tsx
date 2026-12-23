'use client';

import { useState, type ComponentProps } from 'react';
import { Dialog } from './dialog';
import { Checkbox } from './field';

const DOCUMENTS = ['Términos y Condiciones', 'Aviso de Privacidad'] as const;

type LegalConsentProps = Omit<ComponentProps<typeof Checkbox>, 'description'>;

/** Placeholder texts: connect the versioned legal documents before the public release. */
export function LegalConsent(props: LegalConsentProps) {
  const [openDocument, setOpenDocument] = useState<string | null>(null);
  return (
    <div className="rounded-control bg-field px-4 py-2">
      <Checkbox {...props} />
      <p className="flex flex-wrap gap-x-4">
        {DOCUMENTS.map((title) => (
          <button
            key={title}
            type="button"
            onClick={() => setOpenDocument(title)}
            className="min-h-11 text-sm font-semibold text-primary underline underline-offset-4"
          >
            {title}
          </button>
        ))}
      </p>
      <Dialog isOpen={openDocument !== null} title={openDocument ?? ''} onClose={() => setOpenDocument(null)}>
        <p className="text-sm leading-relaxed text-muted">
          Documento pendiente de integración. Esta versión de prueba no constituye aceptación legal ni
          recopila datos reales.
        </p>
      </Dialog>
    </div>
  );
}
