import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE_URL } from '@/shared/config/env';
import { SignOutListener } from '@/shared/ui/sign-out-listener';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' });

const DESCRIPTION =
  'Simula, documenta y da seguimiento a préstamos entre personas que se conocen. YUNTOX no presta dinero.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'YUNTOX · Cuentas claras, amistades intactas', template: '%s · YUNTOX' },
  description: DESCRIPTION,
  openGraph: { type: 'website', locale: 'es_MX', siteName: 'YUNTOX', description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: '#100b68' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX" className={jakarta.variable} data-scroll-behavior="smooth">
      <body>
        <a
          href="#content"
          className="sr-only z-50 rounded-control bg-primary px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Saltar al contenido
        </a>
        {children}
        <SignOutListener />
      </body>
    </html>
  );
}
