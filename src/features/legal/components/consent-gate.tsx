'use client';

import { useRef, useState, type ReactNode } from 'react';
import { CONSENT_REQUIRED } from '@/shared/config/messages';
import { formatDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { DraftNotice } from '@/shared/ui/draft-notice';
import { LegalConsent } from '@/shared/ui/legal-consent';
import { notifyError } from '@/shared/ui/notify-error';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useAcceptConsents, useConsents } from '../data/consent-queries';
import { GENERAL_DOCUMENTS, LEGAL_DOCUMENTS, pendingConsents } from '@/shared/domain/consent';

const TITLES = { terms: 'Términos y condiciones', privacy: 'Aviso de privacidad' } as const;

/** Nothing of the account opens until the current version of both documents is accepted. */
export function ConsentGate({ children }: { children: ReactNode }) {
  const query = useConsents();
  const accept = useAcceptConsents();
  const [isChecked, setIsChecked] = useState(false);
  const [isMissing, setIsMissing] = useState(false);
  const box = useRef<HTMLInputElement>(null);

  return (
    <QueryState query={query}>
      {(records) => {
        const pending = pendingConsents(records, GENERAL_DOCUMENTS);
        if (!pending.length) return children;
        const changed = GENERAL_DOCUMENTS.filter(
          (id) => pending.includes(id) && records.some(({ document }) => document === id),
        );
        return (
          <div className="mx-auto max-w-xl">
            <PageHeader
              title={changed.length ? 'Actualizamos nuestros documentos' : 'Antes de continuar'}
              description="Lee los Términos y condiciones y el Aviso de privacidad. Para seguir hace falta tu aceptación."
            />
            <div className="mb-4 space-y-3">
              {changed.length ? (
                <div className="text-sm leading-relaxed">
                  <p className="font-semibold">Estos textos cambiaron desde tu última aceptación:</p>
                  <ul className="list-disc pl-5">
                    {changed.map((id) => (
                      <li key={id}>
                        {TITLES[id]}: versión {LEGAL_DOCUMENTS[id].version} del{' '}
                        {formatDate(LEGAL_DOCUMENTS[id].date)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <DraftNotice />
            </div>
            <form
              noValidate
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!isChecked) {
                  box.current?.focus();
                  return setIsMissing(true);
                }
                accept.mutate(pending, { onError: (error) => notifyError(error) });
              }}
            >
              <LegalConsent
                ref={box}
                label="He leído y acepto los Términos y condiciones y el Aviso de privacidad (borradores)."
                checked={isChecked}
                error={isMissing && !isChecked ? CONSENT_REQUIRED : undefined}
                onChange={(event) => setIsChecked(event.target.checked)}
              />
              <Button type="submit" fullWidth isLoading={accept.isPending}>
                Aceptar y continuar
              </Button>
            </form>
          </div>
        );
      }}
    </QueryState>
  );
}
