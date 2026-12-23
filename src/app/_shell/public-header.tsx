import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { Logo } from '@/shared/ui/logo';

export const Header = () => (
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
