import Image from 'next/image';
import type { ReactNode } from 'react';
import { AuthFlowProvider } from '@/features/auth/components/auth-flow';
import { ROUTES } from '@/shared/config/routes';
import { Logo } from '@/shared/ui/logo';
import { Providers } from '../providers';

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <Providers>
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <Logo href={ROUTES.landing} isInverse />
        <div>
          <div className="mb-10 inline-block rounded-card bg-field p-6">
            <Image
              src="/illustrations/agreement-shield.svg"
              alt=""
              width={320}
              height={240}
              unoptimized
              loading="eager"
            />
          </div>
          <p className="max-w-md text-4xl leading-tight font-extrabold tracking-tight">
            Cuentas claras, amistades intactas.
          </p>
          <p className="mt-4 max-w-md leading-relaxed text-violet">
            Documenta tus préstamos con personas que conoces, de forma clara y organizada.
          </p>
        </div>
        <p className="text-sm text-violet">YUNTOX no presta dinero ni es una entidad financiera.</p>
      </aside>
      <main id="content" className="flex flex-col px-4 py-6 sm:px-8 lg:justify-center lg:py-12">
        <div className="mb-10 lg:hidden">
          <Logo href={ROUTES.landing} />
        </div>
        <div className="mx-auto w-full max-w-md">
          <AuthFlowProvider>{children}</AuthFlowProvider>
        </div>
      </main>
    </div>
  </Providers>
);

export default AuthLayout;
