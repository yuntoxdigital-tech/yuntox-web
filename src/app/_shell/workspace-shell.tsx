'use client';

import { Calculator, FileText, FolderOpen, House, LogOut, UserRound, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useSignOut } from '@/features/auth/components/use-sign-out';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { classNames } from '@/shared/lib/class-names';
import { maskPhone } from '@/shared/lib/phone';
import { IconButton } from '@/shared/ui/button';
import { Logo } from '@/shared/ui/logo';
import { Notifications } from './notifications';

interface Destination {
  href: Route;
  label: string;
  icon: LucideIcon;
}

const DESTINATIONS: readonly Destination[] = [
  { href: ROUTES.home, label: 'Inicio', icon: House },
  { href: ROUTES.agreements, label: 'Acuerdos', icon: FolderOpen },
  { href: ROUTES.simulator, label: 'Simulador', icon: Calculator },
  { href: ROUTES.documents, label: 'Documentos', icon: FileText },
  { href: ROUTES.profile, label: 'Perfil', icon: UserRound },
];

function NavigationLink({ href, label, icon: Icon }: Destination) {
  const isCurrent = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={classNames(
        'flex min-h-12 flex-col items-center justify-center gap-1 rounded-control px-1 text-xs font-semibold transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm',
        isCurrent ? 'text-primary lg:bg-violet' : 'text-muted hover:text-primary lg:hover:bg-field',
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      {/* With very large text the bottom bar keeps the icons and hides the labels from view only. */}
      <span className="tracking-tight whitespace-nowrap lg:tracking-normal @max-[18rem]:sr-only">
        {label}
      </span>
    </Link>
  );
}

export function WorkspaceShell({ phone, children }: { phone: string; children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white p-4 lg:flex">
        <div className="mb-6 px-2">
          <Logo href={ROUTES.home} />
        </div>
        <nav aria-label="Principal" className="space-y-1">
          {DESTINATIONS.map((destination) => (
            <NavigationLink key={destination.href} {...destination} />
          ))}
        </nav>
        <p className="mt-auto px-2 text-xs leading-relaxed text-muted">
          YUNTOX no presta dinero ni es una entidad financiera.
        </p>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-white/95 px-4 py-2 backdrop-blur sm:px-6">
          <div className="lg:hidden">
            <Logo href={ROUTES.home} />
          </div>
          {IS_DEMO ? (
            <p className="hidden text-sm font-semibold text-muted md:block">
              Demostración con datos ficticios
            </p>
          ) : null}
          <div className="ml-auto flex items-center gap-1">
            <span className="hidden text-sm font-semibold text-muted tabular-nums sm:block">
              {maskPhone(phone)}
            </span>
            <Notifications />
            <IconButton label="Cerrar sesión" icon={LogOut} onClick={() => void signOut()} />
          </div>
        </header>
        <main id="content" className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-8 lg:pb-12">
          {children}
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="@container fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="grid grid-cols-5">
          {DESTINATIONS.map((destination) => (
            <NavigationLink key={destination.href} {...destination} />
          ))}
        </div>
      </nav>
    </div>
  );
}
