'use client';

import { Info, Scale } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextButton } from '@/shared/ui/text-button';
import { REFERENCES, type ReferenceTopic } from '../data/references';
import { LegalList } from './legal-list';
import { MarketTable } from './market-table';

export function ReferenceButton({ topic }: { topic: ReferenceTopic }) {
  const [isOpen, setIsOpen] = useState(false);
  const { title, introduction, notices } = REFERENCES[topic];
  const close = () => setIsOpen(false);
  return (
    <>
      <TextButton onClick={() => setIsOpen(true)}>
        <Info aria-hidden className="size-4 shrink-0" />
        {title}
      </TextButton>
      <Dialog
        isOpen={isOpen}
        title={title}
        onClose={close}
        footer={
          <Button fullWidth onClick={close}>
            Entendido
          </Button>
        }
        pinned={
          // One box without icons: with large text every line of this area is needed for the words.
          <div className="space-y-2 rounded-control bg-accent-soft p-[min(1rem,3vw)] text-sm leading-relaxed text-accent-strong">
            {notices.map((notice) => (
              <p key={notice}>{notice}</p>
            ))}
          </div>
        }
      >
        <div className="rounded-control bg-field p-[min(1rem,3vw)] text-center">
          {topic === 'market' ? (
            <Image
              src="/illustrations/market-reference.svg"
              alt=""
              width={160}
              height={100}
              unoptimized
              className="mx-auto"
            />
          ) : (
            <span className="mx-auto mb-2 grid size-12 place-items-center rounded-full bg-white text-primary">
              <Scale aria-hidden className="size-6" />
            </span>
          )}
          <p className="text-sm leading-relaxed text-muted">{introduction}</p>
        </div>
        {topic === 'market' ? <MarketTable /> : <LegalList />}
      </Dialog>
    </>
  );
}
