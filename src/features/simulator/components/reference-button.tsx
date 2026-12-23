'use client';

import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { formatDate } from '@/shared/lib/dates';
import { Dialog } from '@/shared/ui/dialog';
import { ExternalTextLink } from '@/shared/ui/external-text-link';
import { TextButton } from '@/shared/ui/text-button';
import { Notice } from '@/shared/ui/notice';
import { REFERENCES, REFERENCES_CHECKED_ON, type ReferenceTopic } from '../data/references';

export function ReferenceButton({ topic }: { topic: ReferenceTopic }) {
  const [isOpen, setIsOpen] = useState(false);
  const { title, introduction, closing, items } = REFERENCES[topic];
  return (
    <>
      <TextButton onClick={() => setIsOpen(true)}>{title}</TextButton>
      <Dialog isOpen={isOpen} title={title} onClose={() => setIsOpen(false)}>
        <p className="text-sm leading-relaxed text-muted">
          {introduction} Consultadas el {formatDate(REFERENCES_CHECKED_ON)}.
        </p>
        <ul className="my-4 divide-y divide-line">
          {items.map((item) => (
            <li key={item.url} className="py-4">
              <p className="text-xs font-semibold text-muted">{item.source}</p>
              <p className="mt-1 font-semibold">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.summary}</p>
              <ExternalTextLink href={item.url}>
                Abrir fuente
                <ExternalLink aria-hidden className="size-4" />
                <span className="sr-only">de {item.title}, en otra pestaña</span>
              </ExternalTextLink>
            </li>
          ))}
        </ul>
        <Notice tone="warning">{closing}</Notice>
      </Dialog>
    </>
  );
}
