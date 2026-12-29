import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ROUTES } from '@/shared/config/routes';
import { isReinforced } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

const CARD = 'flex gap-3 rounded-card border border-line bg-white p-4 text-sm';

/** What comes after the acceptance. A trust agreement has nothing to formalize. */
export function NextSteps({ folio, safeguards }: Pick<Agreement, 'folio' | 'safeguards'>) {
  const step = (number: number, title: string, about: string) => (
    <>
      <span aria-hidden className="font-extrabold text-primary">
        {number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-muted">{about}</span>
      </span>
    </>
  );
  return (
    <section aria-labelledby="next-steps">
      <h2 id="next-steps" className="mb-2 font-extrabold text-navy">
        Próximos pasos
      </h2>
      <ol className="space-y-2">
        <li>
          <Link href={ROUTES.agreement(folio)} className={`${CARD} hover:border-primary`}>
            {step(
              1,
              'Revisa el detalle del acuerdo',
              'Verifica el calendario de cuotas, plazos pactados e intereses acordados.',
            )}
            <ArrowRight aria-hidden className="size-4 shrink-0 self-center text-primary" />
          </Link>
        </li>
        {isReinforced(safeguards) ? (
          <li className={CARD}>
            {step(2, 'Completa la formalización', 'Firma digital según el nivel de protección seleccionado.')}
          </li>
        ) : null}
      </ol>
    </section>
  );
}
