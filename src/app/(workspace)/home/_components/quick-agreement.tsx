'use client';

import Image from 'next/image';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';

export const QuickAgreement = () => (
  <section className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-card bg-navy p-6 text-white sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8">
    <div>
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Crea un pagaré digital</h2>
      <p className="mt-2 mb-6 max-w-md leading-relaxed text-violet">
        Documenta tu acuerdo en pocos pasos, con firma electrónica al formalizar.
      </p>
      <ButtonLink href={ROUTES.newAgreement({ quick: true })} variant="accent">
        Nuevo acuerdo rápido
      </ButtonLink>
    </div>
    <div className="hidden rounded-card bg-field p-4 sm:block">
      <Image
        src="/illustrations/promissory-note.svg"
        alt=""
        width={200}
        height={150}
        unoptimized
        loading="eager"
      />
    </div>
  </section>
);
