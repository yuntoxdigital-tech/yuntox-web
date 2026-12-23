import Image from 'next/image';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';

export const ClosingCall = () => (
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
