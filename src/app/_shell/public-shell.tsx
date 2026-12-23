import type { ReactNode } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button';
import { Logo } from '@/shared/ui/logo';

const Header = () => (
  <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
      <Logo href={ROUTES.landing} />
      <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-2">
        <span className="hidden sm:block">
          <ButtonLink href={ROUTES.simulator} variant="ghost">
            Simulador
          </ButtonLink>
        </span>
        {/* Signed-in people land on their space; everyone else is sent to sign in. */}
        <ButtonLink href={ROUTES.home} variant="ghost">
          Entrar
        </ButtonLink>
        <span className="hidden min-[420px]:block">
          <ButtonLink href={ROUTES.register}>Crear cuenta</ButtonLink>
        </span>
      </nav>
    </div>
  </header>
);

const Footer = () => (
  <footer className="bg-navy text-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
      <Logo href={ROUTES.landing} isInverse />
      <p className="max-w-xl text-sm leading-relaxed text-violet">
        YUNTOX ofrece herramientas digitales para documentar acuerdos entre personas. No presta dinero, no
        capta recursos ni es una entidad financiera.
      </p>
    </div>
  </footer>
);

export const PublicShell = ({ children }: { children: ReactNode }) => (
  <>
    <Header />
    <main id="content">{children}</main>
    <Footer />
  </>
);
