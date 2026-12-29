import Link from 'next/link';
import { ROUTES } from '@/shared/config/routes';
import { Logo } from '@/shared/ui/logo';

const LINK = 'inline-flex min-h-11 items-center underline underline-offset-4';

export const Footer = () => (
  <footer className="bg-navy text-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:px-6 md:flex-row md:flex-wrap md:items-center md:justify-between">
      <Logo href={ROUTES.landing} isInverse />
      <p className="max-w-xl text-sm leading-relaxed text-violet">
        YUNTOX ofrece herramientas digitales para documentar acuerdos entre personas. No presta dinero, no
        capta recursos ni es una entidad financiera.
      </p>
      <nav aria-label="Legal" className="flex flex-wrap gap-x-6 text-sm font-semibold">
        <Link href={ROUTES.terms} className={LINK}>
          Términos y condiciones
        </Link>
        <Link href={ROUTES.privacy} className={LINK}>
          Aviso de privacidad
        </Link>
      </nav>
    </div>
  </footer>
);
