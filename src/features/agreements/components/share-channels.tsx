'use client';

import { Mail, MessageCircle, MessageSquare, Share2 } from 'lucide-react';
import { appearance } from '@/shared/ui/button-appearance';
import { Button } from '@/shared/ui/button';
import { useAppNotOpened } from './use-app-not-opened';

interface ShareChannelsProps {
  /** Message and link, as they are sent. */
  text: string;
  subject: string;
  /** Only the channels that can be told apart are recorded; the system sheet does not say which it was. */
  onSent: (channel: 'whatsapp' | 'sms' | 'email') => void;
}

/** Each channel opens with the message ready, and the person edits it there. No contacts are read. */
export function ShareChannels({ text, subject, onSent }: ShareChannelsProps) {
  const encoded = encodeURIComponent(text);
  // A computer has nowhere to write a text message from.
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const linkStyle = appearance({ variant: 'secondary' });
  const { isNotOpened, watch } = useAppNotOpened();
  const send = (channel: 'whatsapp' | 'sms' | 'email') => {
    watch();
    onSent(channel);
  };

  const openSystemSheet = async () => {
    try {
      await navigator.share({ text });
    } catch {
      // Closing the sheet rejects too, and copying stays available.
    }
  };

  return (
    <div className="@container">
      {/* Cells of one size: two columns when they fit, and an odd last one takes the whole row. */}
      <div className="grid grid-cols-1 gap-3 *:h-full *:w-full @min-[16rem]:grid-cols-2 @min-[16rem]:[&>:last-child:nth-child(odd)]:col-span-2">
        <a
          className={appearance({ variant: 'primary' })}
          href={`https://wa.me/?text=${encoded}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => send('whatsapp')}
        >
          <MessageCircle aria-hidden className="size-4 shrink-0" />
          WhatsApp
        </a>
        {isTouch ? (
          <a className={linkStyle} href={`sms:?&body=${encoded}`} onClick={() => send('sms')}>
            <MessageSquare aria-hidden className="size-4 shrink-0" />
            Mensaje de texto
          </a>
        ) : null}
        {/* Mail wants CRLF between lines (RFC 6068). */}
        <a
          className={linkStyle}
          href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encoded.replaceAll('%0A', '%0D%0A')}`}
          onClick={() => send('email')}
        >
          <Mail aria-hidden className="size-4 shrink-0" />
          Correo
        </a>
        {'share' in navigator ? (
          <Button variant="secondary" icon={Share2} onClick={() => void openSystemSheet()}>
            Más opciones
          </Button>
        ) : null}
      </div>
      <p aria-live="polite" className="text-sm font-semibold text-muted not-empty:mt-3">
        {isNotOpened ? 'No se pudo abrir esa app. Copia el enlace y pégalo donde quieras.' : ''}
      </p>
    </div>
  );
}
