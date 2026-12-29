'use client';

import type { ComponentProps } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { Checkbox } from './checkbox';
import { STYLE } from './link-style';

const DOCUMENTS = [
  { href: ROUTES.terms, title: 'Términos y condiciones' },
  { href: ROUTES.privacy, title: 'Aviso de privacidad' },
] as const;

type LegalConsentProps = Omit<ComponentProps<typeof Checkbox>, 'description'>;

/** The documents open in another tab, so what was typed here stays. */
export function LegalConsent(props: LegalConsentProps) {
  return (
    <div className="rounded-control bg-field px-4 py-2">
      <Checkbox {...props} />
      <p className="flex flex-wrap gap-x-4">
        {DOCUMENTS.map(({ href, title }) => (
          <a key={href} href={href} target="_blank" rel="noopener" className={STYLE}>
            {title}
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        ))}
      </p>
    </div>
  );
}
