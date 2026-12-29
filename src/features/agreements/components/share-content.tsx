'use client';

import { ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { displayName } from '@/shared/domain/loan';
import { formatShortMoney } from '@/shared/lib/money';
import { Notice } from '@/shared/ui/notice';
import { QueryState } from '@/shared/ui/query-state';
import { recordShareChannel, type useShareLink } from '../data/share-link-queries';
import { nounOf, titled } from '../domain/noun';
import type { ShareChannel } from '../domain/share-link';
import type { Agreement } from '../domain/types';
import { CopyActions } from './copy-actions';
import { ShareChannels } from './share-channels';

/** The message of the invitation; the link follows it. */
const invitationText = (agreement: Agreement, url: string): string =>
  `Hola ${agreement.counterpartyName}, te envié una ${nounOf(agreement)} de préstamo por ${formatShortMoney(agreement.quote.terms.principalCents)} MXN en YUNTOX. Revísala aquí: ${url}`;

interface ShareContentProps {
  agreement: Agreement;
  link: ReturnType<typeof useShareLink>;
}

/** The link, its preview and the ways to send it. */
export function ShareContent({ agreement, link }: ShareContentProps) {
  const { folio, counterpartyName, quote } = agreement;
  const record = (channel: ShareChannel) => recordShareChannel(agreement, channel);
  const subject = `${titled(nounOf(agreement))} de préstamo`;
  return (
    <QueryState query={link}>
      {({ token }) => {
        const url = `${window.location.origin}${ROUTES.shared(token)}`;
        const text = invitationText(agreement, url);
        return (
          <div className="@container">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-control bg-field p-[min(1rem,3vw)] text-sm">
                <Image
                  src="/illustrations/agreement-shield.svg"
                  alt=""
                  width={56}
                  height={56}
                  unoptimized
                  className="size-14 shrink-0 @max-[16rem]:hidden"
                />
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-extrabold">{displayName(quote.terms)}</p>
                  <p className="font-semibold">
                    {subject} — {formatShortMoney(quote.terms.principalCents)} MXN ·{' '}
                    {quote.installments.length} pagos
                  </p>
                  <p className="text-muted">Folio {folio}</p>
                </div>
              </div>
              {/* With very large text they go first, to stay in view. Nothing above them takes the focus. */}
              <div className="@max-[16rem]:order-first">
                <ShareChannels subject={`${subject} en YUNTOX`} text={text} onSent={record} />
              </div>
              <div className="space-y-2 rounded-control border border-line p-[min(1rem,3vw)] text-sm">
                <p className="break-all" data-share-url>
                  {url}
                </p>
                <CopyActions
                  actions={[
                    {
                      label: 'Copiar enlace',
                      text: url,
                      done: 'Enlace copiado al portapapeles',
                      onDone: () => record('copy'),
                    },
                    { label: 'Copiar mensaje', text, done: 'Mensaje copiado.', onDone: () => record('copy') },
                  ]}
                />
                <p className="text-muted">La liga deja de servir a los 30 días sin respuesta.</p>
              </div>
            </div>
            <div className="mt-4 space-y-4">
              <p className="flex items-start gap-2 text-sm text-muted">
                <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>No necesitas dar acceso a tus contactos: tú eliges a quién enviar la liga</span>
              </p>
              <p className="text-sm font-semibold text-muted">Mensaje para {counterpartyName}</p>
              <p className="rounded-control bg-success-soft p-4 text-sm leading-relaxed wrap-anywhere">
                {text}
              </p>
              {IS_DEMO ? (
                <Notice>
                  En esta versión de prueba la liga solo funciona en este mismo navegador y deja de funcionar
                  al cerrar sesión. YUNTOX todavía no envía mensajes: envíalo y después márcalo como enviado.
                </Notice>
              ) : null}
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}
