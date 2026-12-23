import { Check } from 'lucide-react';
import { SAFEGUARD_IDS, SAFEGUARDS } from '@/features/agreements/domain/safeguards';

const LEVELS = [
  {
    tier: 'basic',
    title: 'Básico',
    description: 'Para préstamos pequeños entre personas de confianza. Sin firma electrónica.',
  },
  {
    tier: 'reinforced',
    title: 'Reforzado',
    description: 'Contrato o pagaré con firma electrónica al formalizar, y garantías adicionales.',
  },
] as const;

export const ProtectionLevels = () => (
  <section className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
    <div>
      <h2 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
        Tú eliges cuánto respaldo
      </h2>
      <p className="mt-4 leading-relaxed text-muted">
        El costo del servicio se muestra antes de formalizar. Simular y compartir una propuesta no genera
        cargos.
      </p>
    </div>
    <div className="grid-cols-1 divide-y divide-line border-y border-line sm:grid sm:grid-cols-2 sm:divide-x sm:divide-y-0">
      {LEVELS.map(({ tier, title, description }) => (
        <div key={tier} className="py-8 sm:px-8">
          <h3 className="text-xl font-extrabold">{title}</h3>
          <p className="mt-2 leading-relaxed text-muted">{description}</p>
          <ul className="mt-5 space-y-3">
            {SAFEGUARD_IDS.filter((id) => SAFEGUARDS[id].tier === tier).map((id) => (
              <li key={id} className="flex gap-3 text-sm font-semibold">
                <Check aria-hidden className="size-5 shrink-0 text-primary" />
                {SAFEGUARDS[id].label}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  </section>
);
