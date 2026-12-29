import type { Metadata } from 'next';
import Image from 'next/image';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { readAccount } from '@/server/session';
import { ROUTES } from '@/shared/config/routes';
import { ButtonLink } from '@/shared/ui/button-link';
import { readDestination } from '@/shared/lib/destination';

export const metadata: Metadata = { title: 'Cuenta creada', robots: { index: false } };

export default async function AccountCreatedPage({ searchParams }: PageProps<'/register/complete'>) {
  if (!(await readAccount())) redirect(ROUTES.register);
  const destination = readDestination((await searchParams).next);
  const isHeadingSomewhere = destination !== ROUTES.home;
  return (
    <div className="text-center">
      <Image
        src="/illustrations/account-created.png"
        alt=""
        width={240}
        height={308}
        className="mx-auto mb-6"
        loading="eager"
      />
      <AuthHeading title="¡Tu cuenta está lista!">
        Completa tu perfil para formalizar acuerdos, o explora primero.
      </AuthHeading>
      <div className="space-y-3">
        {isHeadingSomewhere ? (
          <ButtonLink href={destination as Route} fullWidth>
            Continuar donde me quedé
          </ButtonLink>
        ) : null}
        <ButtonLink href={ROUTES.profile} variant={isHeadingSomewhere ? 'ghost' : 'primary'} fullWidth>
          Completar mi perfil
        </ButtonLink>
        {isHeadingSomewhere ? null : (
          <ButtonLink href={ROUTES.home} variant="ghost" fullWidth>
            Ir al inicio
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
