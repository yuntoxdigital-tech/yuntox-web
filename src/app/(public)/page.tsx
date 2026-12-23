import type { Metadata } from 'next';
import Image from 'next/image';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button';
import { businessDate } from '@/shared/lib/dates';
import { ProposalPreview } from './_components/proposal-preview';
import { ProtectionLevels } from './_components/protection-levels';
import { Steps } from './_components/steps';

export const metadata: Metadata = { alternates: { canonical: '/' } };

/** The example uses today's date, so the page is rebuilt once a day. */
export const revalidate = 86_400;

const Hero = () => (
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

const ClosingCall = () => (
  <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
    <div className="flex flex-col items-start justify-between gap-6 rounded-card bg-violet p-6 sm:p-10 md:flex-row md:items-center">
      <Image
        src="/illustrations/onboarding-agreement.svg"
        alt=""
        width={200}
        height={150}
        unoptimized
        className="hidden shrink-0 rounded-card bg-white p-3 lg:block"
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          Empieza por los números
        </h2>
        <p className="mt-2 leading-relaxed text-ink">
          Calcula las cuotas, compártelas y decidan juntos si quieren formalizar.
        </p>
      </div>
      <div className="shrink-0">
        <ButtonLink href={ROUTES.simulator} variant="accent">
          Abrir el simulador
        </ButtonLink>
      </div>
    </div>
  </section>
);

const LandingPage = () => (
  <>
    <Hero />
    <Steps />
    <ProtectionLevels />
    <ClosingCall />
  </>
);

export default LandingPage;
