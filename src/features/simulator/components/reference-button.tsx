'use client';

import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { formatDate } from '@/shared/lib/dates';
import { Dialog } from '@/shared/ui/dialog';
import { Notice } from '@/shared/ui/notice';
import { REFERENCES, REFERENCES_CHECKED_ON, type ReferenceTopic } from '../data/references';

export function ReferenceButton({ topic }: { topic: ReferenceTopic }) {
  const [isOpen, setIsOpen] = useState(false);
  const { title, introduction, closing, items } = REFERENCES[topic];
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="min-h-11 text-sm font-bold text-primary underline underline-offset-4"
      >
        {title}
      </button>
      <Dialog isOpen={isOpen} title={title} onClose={() => setIsOpen(false)}>
        <p className="text-sm leading-relaxed text-muted">
          {introduction} Consultadas el {formatDate(REFERENCES_CHECKED_ON)}.
        </p>
        <ul className="my-4 divide-y divide-line">
          {items.map((item) => (
            <li key={item.url} className="py-4">
              <p className="text-xs font-semibold text-muted">{item.source}</p>
              <p className="mt-1 font-bold">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.summary}</p>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-primary underline underline-offset-4"
              >
                Abrir fuente
                <ExternalLink aria-hidden className="size-4" />
                <span className="sr-only">de {item.title}, en otra pestaña</span>
              </a>
            </li>
          ))}
        </ul>
        <Notice tone="warning">{closing}</Notice>
      </Dialog>
    </>
  );
}
