import type { ReactNode } from 'react';
import { Header } from './public-header';
import { Footer } from './public-footer';

/** On a short page the footer stays at the bottom of the screen. */
export const PublicShell = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-dvh flex-col">
    <Header />
    <main id="content" className="flex-1">
      {children}
    </main>
    <Footer />
  </div>
);
