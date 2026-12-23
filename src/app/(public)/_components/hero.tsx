import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { businessDate } from '@/shared/lib/dates';
import { ProposalPreview } from './proposal-preview';

export const Hero = () => (
  <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:py-24">
    <div>
      <h1 className="text-[min(2.25rem,15vw)] leading-[1.08] font-extrabold tracking-tight text-navy sm:text-5xl lg:text-6xl">
        Cuentas claras, amistades intactas
      </h1>
      <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
        Pon por escrito los préstamos con personas que conoces: cuánto, cuándo se paga y qué pasa si hay un
        atraso.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href={ROUTES.simulator} variant="accent">
          Simular un préstamo
        </ButtonLink>
        <ButtonLink href={ROUTES.register} variant="secondary">
          Crear cuenta
        </ButtonLink>
      </div>
      <p className="mt-4 text-sm text-muted">El simulador es gratis y no pide registro.</p>
    </div>
    <ProposalPreview today={businessDate()} />
  </section>
);
